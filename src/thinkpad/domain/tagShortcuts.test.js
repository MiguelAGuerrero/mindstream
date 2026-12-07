import { describe, expect, it } from "vitest";
import { normalizeTagShortcuts, setTagShortcut, clearTagShortcut, withShippedMoves, isShippedMove, movesOf, moveSteps, SHIPPED_MOVES, SHIPPED_ROUTINES } from "./tagShortcuts";

const doubt = { label: "Doubt it", steps: [{ prompt: "What would make this false?" }, { prompt: "  " }] };

describe("tag shortcuts", () => {
  it("declares one workflow per tag, keeping a copy of its steps", () => {
    const map = setTagShortcut({}, "question", doubt);
    expect(map).toEqual({ question: { label: "Doubt it", steps: [{ prompt: "What would make this false?", produces: "text" }] } });
  });

  it("replaces the shortcut for the same tag and keeps the others", () => {
    let map = setTagShortcut({}, "question", doubt);
    map = setTagShortcut(map, "expand", { label: "Branch", steps: [{ prompt: "What else could follow?" }] });
    map = setTagShortcut(map, "question", { label: "Steelman", steps: [{ prompt: "Make the best case." }] });
    expect(Object.keys(map).sort()).toEqual(["expand", "question"]);
    expect(map.question.label).toBe("Steelman");
  });

  it("ignores unknown tags and empty workflows (same ref)", () => {
    const map = setTagShortcut({}, "question", doubt);
    expect(setTagShortcut(map, "nope", doubt)).toBe(map);
    expect(setTagShortcut(map, "expand", { label: "x", steps: [] })).toBe(map);
    expect(setTagShortcut(map, "question", doubt)).toBe(map); // unchanged
  });

  it("clears a tag's shortcut", () => {
    const map = setTagShortcut({}, "question", doubt);
    expect(clearTagShortcut(map, "question")).toEqual({});
    expect(clearTagShortcut({}, "question")).toEqual({});
  });

  it("normalizes stored data, dropping anything unusable", () => {
    expect(normalizeTagShortcuts({ question: doubt, expand: { label: "", steps: [{ prompt: "x" }] }, bogus: doubt, converge: "x" }))
      .toEqual({ question: { label: "Doubt it", steps: [{ prompt: "What would make this false?", produces: "text" }] } });
    expect(normalizeTagShortcuts(null)).toEqual({});
  });

  it('reads a stored decision step under the old marker ("call") and keeps it under the new one ("decide")', () => {
    const stored = { question: { label: "Pick", steps: [{ prompt: "Which?", expects: "call", options: ["a"] }] } };
    expect(normalizeTagShortcuts(stored).question.steps).toEqual([{ prompt: "Which?", produces: "text", expects: "decide", options: ["a"] }]);
  });
});

describe("moves: a tag that runs a routine (Revision 79)", () => {
  it("ships Doubt with a routine and nothing for Expand or Flag", () => {
    const map = withShippedMoves({});
    expect(Object.keys(map)).toEqual(["question"]);
    expect(map.question.label).toBe("Doubt");
    expect(map.question.steps.map((s) => s.prompt)).toEqual(SHIPPED_MOVES.question.steps.map((s) => s.prompt));
  });

  it("offers only the tags that have a routine, named by it", () => {
    expect(movesOf(withShippedMoves({})).filter((m) => m.tag).map((m) => [m.tag, m.label, m.glyph])).toEqual([["question", "Doubt", "?"]]);
    const mine = setTagShortcut(withShippedMoves({}), "expand", { label: "Say more", steps: [{ prompt: "And then?" }] });
    expect(movesOf(mine).filter((m) => m.tag).map((m) => m.label)).toEqual(["Doubt", "Say more"]);
    expect(movesOf({}).filter((m) => m.tag)).toEqual([]);
  });

  it("lets the person's own routine replace the shipped one, and brings the shipped one back when theirs is removed", () => {
    const mine = setTagShortcut(withShippedMoves({}), "question", { label: "My doubt", steps: [{ prompt: "Why?" }] });
    expect(mine.question.label).toBe("My doubt");
    expect(isShippedMove(mine, "question")).toBe(false);
    const back = withShippedMoves(clearTagShortcut(mine, "question"));
    expect(back.question.label).toBe("Doubt");
    expect(isShippedMove(back, "question")).toBe(true);
    expect(isShippedMove(back, "expand")).toBe(false);
  });
});

describe("moves that tag nothing (Revision 79)", () => {
  it("offers the shipped routines after the tags' moves, each with when to use it", () => {
    const moves = movesOf(withShippedMoves({}));
    expect(moves.map((m) => m.label)).toEqual(["Doubt", "Find the question", "Decide", "Weigh options"]);
    expect(moves.every((m) => m.when && m.steps > 1)).toBe(true);
    expect(moves.slice(1).every((m) => m.tag === null)).toBe(true);
  });

  it("gives a move's steps by its id, the person's own routine for a tag first", () => {
    expect(moveSteps(withShippedMoves({}), "decide").length).toBe(9);
    expect(moveSteps(withShippedMoves({}), "question")[0].prompt).toBe(SHIPPED_MOVES.question.steps[0].prompt);
    const mine = withShippedMoves({ question: { label: "Mine", steps: [{ prompt: "One", produces: "text" }] } });
    expect(moveSteps(mine, "question").map((s) => s.prompt)).toEqual(["One"]);
    expect(moveSteps(mine, "nothing")).toEqual([]);
  });

  it("is well formed: every step names what it gives, takes only what came before, and the first takes the passage", () => {
    for (const r of [...SHIPPED_ROUTINES, SHIPPED_MOVES.question]) {
      expect(r.steps[0].takes).toEqual(["given"]);
      r.steps.forEach((s, i) => {
        expect(s.gives, `${r.label} step ${i + 1}`).toBeTruthy();
        expect(s.takes.length).toBeGreaterThan(0);
        for (const t of s.takes) expect(t === "given" || t < i).toBe(true);
        if (s.optionsFrom != null) expect(s.optionsFrom).toBeLessThan(i);
        expect(s.prompt).not.toMatch(/optional|if any|\bI\b/i);
      });
      expect(new Set(r.steps.map((s) => s.gives)).size).toBe(r.steps.length);
    }
  });

  // Miguel, 2026-12-05: "the procedure itself should encode that methodology ... at various levels of granularity",
  // and "if it can't recursively break down ... there's a problem". A step is answered as it stands, or drilled into.
  it("every step has the practice behind it written out as steps of its own, ending on the same thing by the same name", () => {
    for (const r of [...SHIPPED_ROUTINES, SHIPPED_MOVES.question]) {
      for (const step of moveSteps(withShippedMoves({}), r.id ?? "question")) {
        const where = `${r.label}: ${step.prompt}`;
        expect(step.how?.length, where).toBeGreaterThan(1);
        expect(step.how[0].takes, where).toEqual(["given"]);
        expect(step.how.at(-1).gives, where).toBe(step.gives);
        step.how.forEach((h, i) => {
          expect(h.gives, where).toBeTruthy();
          expect(h.prompt, where).toMatch(/^[A-Z][a-z]+ /);
          expect(h.prompt, where).not.toMatch(/optional|if any|\bI\b|\?$/i);
          for (const t of h.takes) expect(t === "given" || t < i, where).toBe(true);
        });
        expect(new Set(step.how.map((h) => h.gives)).size, where).toBe(step.how.length);
        // A choice is still that choice, made last, from the same things.
        const chosen = !!step.options?.length || step.optionsFrom != null;
        expect(step.how.at(-1).optionsFrom === "caller", where).toBe(chosen);
      }
    }
  });

  // Revision 87: a step makes its output in the form what reads it needs; no later step repairs it.
  it("Find the question asks for open questions from the start, and no step rewrites an earlier answer into shape", () => {
    const steps = moveSteps(withShippedMoves({}), "find-question");
    expect(steps.map((s) => s.gives)).toEqual(["The questions", "The key question", "The use", "The question"]);
    expect(steps[0].prompt).toMatch(/each beginning with how, why, what or which/);
    expect(steps.map((s) => s.prompt).join(" ")).not.toMatch(/a yes or a no/);
  });
});
