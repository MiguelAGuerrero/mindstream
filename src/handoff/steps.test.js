import { describe, expect, it } from "vitest";
import { allProduceText, cleanOptions, cleanStep, cleanSteps, DECIDE, isDecision, stepOptions } from "./steps.js";

describe("cleanStep", () => {
  it("reads strings as text-producing prompts and trims to one line", () => {
    expect(cleanStep("  Reproduce\n it ")).toEqual({ prompt: "Reproduce it", produces: "text" });
    expect(cleanStep({ prompt: " Pick ", produces: "action" })).toEqual({ prompt: "Pick", produces: "action" });
    expect(cleanStep({ prompt: "x", produces: "bogus" }).produces).toBe("text");
  });

  it("keeps a call with cleaned, de-duplicated options", () => {
    expect(cleanStep({ prompt: "Pick a fix", expects: "call", options: [" Pulse ", "", "pulse", "Soft colour", 4] })).toEqual({
      prompt: "Pick a fix",
      produces: "text",
      expects: "decide",
      options: ["Pulse", "Soft colour"],
    });
  });

  it("allows a call with no options (a free answer)", () => {
    expect(cleanStep({ prompt: "Name the risk", expects: "call" })).toEqual({
      prompt: "Name the risk",
      produces: "text",
      expects: "decide",
    });
  });

  it("reads the earlier { title, decision } shape", () => {
    expect(cleanStep({ title: "Pick", decision: { options: ["A", "B"] } })).toEqual({
      prompt: "Pick",
      produces: "text",
      expects: "decide",
      options: ["A", "B"],
    });
    expect(cleanStep({ title: "Free", decision: {} })).toEqual({ prompt: "Free", produces: "text", expects: "decide" });
    expect(cleanStep({ title: "Plain" })).toEqual({ prompt: "Plain", produces: "text" });
  });

  it("is null without a prompt", () => {
    expect(cleanStep("  ")).toBe(null);
    expect(cleanStep({ expects: "call", options: ["a"] })).toBe(null);
    expect(cleanStep(null)).toBe(null);
    expect(cleanStep(7)).toBe(null);
  });
});

describe("cleanSteps / helpers", () => {
  it("drops unusable entries and caps the list and the options", () => {
    expect(cleanSteps(["a", "", null, { prompt: "b" }]).map((s) => s.prompt)).toEqual(["a", "b"]);
    expect(cleanSteps(Array.from({ length: 20 }, (_, i) => `s${i}`))).toHaveLength(12);
    expect(cleanOptions(Array.from({ length: 9 }, (_, i) => `o${i}`))).toHaveLength(6);
    expect(cleanSteps("nope")).toEqual([]);
  });

  it("reads decisions and their options", () => {
    expect(isDecision({ prompt: "x", expects: "call" })).toBe(true);
    expect(isDecision({ prompt: "x" })).toBe(false);
    expect(isDecision(null)).toBe(false);
    expect(stepOptions({ prompt: "x", expects: "call", options: ["a"] })).toEqual(["a"]);
    expect(stepOptions({ prompt: "x", options: ["a"] })).toEqual([]);
  });

  // Slice 3 of the runbook merge: the decision marker is renamed from "call" (the engine's word for a step that runs
  // another routine) to "decide". Readers take both; writers write only the new one.
  describe('the decision marker, renamed from "call" to "decide"', () => {
    it("reads the new name and the old one alike", () => {
      expect(isDecision({ prompt: "x", expects: "decide" })).toBe(true);
      expect(isDecision({ prompt: "x", expects: "call" })).toBe(true);
      expect(isDecision({ prompt: "x", expects: "something else" })).toBe(false);
      expect(stepOptions({ prompt: "x", expects: "decide", options: ["a", "b"] })).toEqual(["a", "b"]);
      expect(stepOptions({ prompt: "x", expects: "call", options: ["a", "b"] })).toEqual(["a", "b"]);
    });

    it("writes only the new name, whichever it read", () => {
      for (const expects of ["decide", "call"]) {
        expect(cleanStep({ prompt: "Pick", expects, options: ["a"] })).toEqual({ prompt: "Pick", produces: "text", expects: DECIDE, options: ["a"] });
      }
      expect(DECIDE).toBe("decide");
      expect(JSON.stringify(cleanSteps([{ prompt: "a", expects: "call" }, { title: "b", decision: {} }]))).not.toContain('"call"');
    });
  });

  it("tells whether every step produces text", () => {
    expect(allProduceText([{ prompt: "a", produces: "text" }])).toBe(true);
    expect(allProduceText([{ prompt: "a", produces: "action" }])).toBe(false);
  });
});

// Revision 125: steps written as indented lines travel as prompts with their own steps (`how`), and back.
describe("indented lines as prompts", () => {
  const LINES = "Break {chapter} into {sections}\nFor every section:\n  Skim it\n  Write its {point}\nJoin the {points}";
  it("reads the lines under a line as its own steps, and prints them back", async () => {
    const { stepsOfLines, linesOfSteps } = await import("./steps.js");
    const steps = stepsOfLines(LINES);
    expect(steps.map((s) => s.prompt)).toEqual(["Break {chapter} into {sections}", "For every section:", "Join the {points}"]);
    expect(steps[1].how.map((s) => s.prompt)).toEqual(["Skim it", "Write its {point}"]);
    expect(linesOfSteps(steps)).toBe(LINES);
  });
  it("drops list marks and reads an indent against the lines above", async () => {
    const { stepsOfLines } = await import("./steps.js");
    const steps = stepsOfLines("1. First\n    - Inner\n   Back a little\nLast");
    expect(steps.map((s) => s.prompt)).toEqual(["First", "Last"]);
    expect(steps[0].how.map((s) => s.prompt)).toEqual(["Inner", "Back a little"]);
    expect(stepsOfLines("  \n")).toEqual([]);
  });
});
