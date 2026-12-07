// Views (roadmap Revision 79; docs/views-and-document-surface-proposal.md §3.2). A routine knows nothing of
// presentation; a view is a general template with slots; a routine fits a view automatically and the person overrides
// only when it is ambiguous; the text stays the source of truth. Expected values come from those decisions and from
// the walk-through of Side by side, never from running the code.
import { describe, expect, it } from "vitest";
import { writeRoutineText, readRoutineText, setAnswer, resultOf } from "./routineText.js";
import { VIEWS, viewById, fit, viewsThatFit, arrange } from "./views.js";
import { formTextFromSteps } from "../thinkpad/domain/formFromSteps.js";

const doubt = [
  { prompt: "What I believe that goes against this is…" },
  { prompt: "Where the two clash is…" },
  { prompt: "So what I think now is…" },
];
const filled = [
  "# What I believe that goes against this is…",
  "Most days I don't start until the afternoon.",
  "# Where the two clash is…",
  "Short-list days would go well. They don't.",
  "# So what I think now is…",
  "Starting is what holds me back most.",
].join("\n\n");

describe("a routine as text", () => {
  it("is each prompt as a heading, the answer under it", () => {
    expect(writeRoutineText(doubt, ["Most days I don't start until the afternoon.", "Short-list days would go well. They don't.", "Starting is what holds me back most."])).toBe(filled);
  });

  it("with no answers is the form ThinkPad has always written", () => {
    const steps = [...doubt, { prompt: "Keep it?", expects: "decide", options: ["Yes", "No"] }];
    expect(writeRoutineText(steps)).toBe(formTextFromSteps(steps));
    expect(writeRoutineText(steps)).toContain("# Keep it?\n\nChoose: Yes / No");
  });

  it("reads back into one answer per step", () => {
    expect(readRoutineText(filled, doubt)).toEqual({
      matched: true, before: "",
      answers: ["Most days I don't start until the afternoon.", "Short-list days would go well. They don't.", "Starting is what holds me back most."],
    });
  });

  it("keeps what was written before the routine, and answers of several paragraphs", () => {
    const text = `My first thought.\n\n# What I believe that goes against this is…\n\nOne.\n\nTwo.\n\n# Where the two clash is…\n\n# So what I think now is…`;
    const read = readRoutineText(text, doubt);
    expect(read).toEqual({ matched: true, before: "My first thought.", answers: ["One.\n\nTwo.", "", ""] });
    expect(writeRoutineText(doubt, read.answers, read.before)).toBe(text);
  });

  it("does not take a decision's list of options for its answer", () => {
    const steps = [{ prompt: "Keep it?", expects: "decide", options: ["Yes", "No"] }];
    expect(readRoutineText("# Keep it?\n\nChoose: Yes / No", steps).answers).toEqual([""]);
    expect(readRoutineText("# Keep it?\n\nChoose: Yes / No\n\nYes", steps).answers).toEqual(["Yes"]);
  });

  it("says so when the text no longer holds the routine's headings", () => {
    expect(readRoutineText("I rewrote all of it.", doubt).matched).toBe(false);
    expect(readRoutineText(filled.replace("# Where the two clash is…", "# Something else"), doubt).matched).toBe(false);
  });

  it("writes one answer and leaves the rest as they were", () => {
    const next = setAnswer(filled, doubt, 1, "They clash on short days.");
    expect(readRoutineText(next, doubt).answers).toEqual(["Most days I don't start until the afternoon.", "They clash on short days.", "Starting is what holds me back most."]);
  });

  it("changes nothing when the answer is the same, or the text does not hold the routine", () => {
    expect(setAnswer(filled, doubt, 1, "Short-list days would go well. They don't.")).toBe(filled);
    expect(setAnswer("I rewrote all of it.", doubt, 1, "x")).toBe("I rewrote all of it.");
    expect(setAnswer(filled, doubt, 7, "x")).toBe(filled);
  });

  it("gives the last step's answer as the result", () => {
    expect(resultOf(filled, doubt)).toBe("Starting is what holds me back most.");
    expect(resultOf(writeRoutineText(doubt, ["a", "b", ""]), doubt)).toBe("");
    expect(resultOf("I rewrote all of it.", doubt)).toBe("");
    expect(resultOf("anything", [])).toBe("");
  });
});

describe("fitting a routine to a view", () => {
  it("Side by side takes the passage and the first answer, the rest underneath, with nothing to set up", () => {
    expect(fit(VIEWS.sideBySide, { given: true, steps: doubt })).toEqual({
      ok: true, slots: { left: ["given"], right: [0], under: [1, 2] },
    });
  });

  it("with no passage given, the first two answers sit side by side", () => {
    expect(fit(VIEWS.sideBySide, { given: false, steps: doubt })).toEqual({ ok: true, slots: { left: [0], right: [1], under: [2] } });
  });

  it("refuses a routine that cannot fill a needed slot, and says why", () => {
    const r = fit(VIEWS.sideBySide, { given: false, steps: [doubt[0]] });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe("Side by side needs 2 things to show; this has 1.");
  });

  it("Line takes any routine, even one with no steps (a plain thread)", () => {
    expect(fit(VIEWS.line, { given: true, steps: doubt })).toEqual({ ok: true, slots: { all: ["given", 0, 1, 2] } });
    expect(fit(VIEWS.line, { given: false, steps: [] })).toEqual({ ok: true, slots: { all: [] } });
  });

  it("lists the views a routine fits, Line always among them", () => {
    expect(viewsThatFit({ given: true, steps: doubt }).map((v) => v.id)).toEqual(["line", "side-by-side"]);
    expect(viewsThatFit({ given: false, steps: [doubt[0]] }).map((v) => v.id)).toEqual(["line"]);
    expect(viewById("side-by-side")).toBe(VIEWS.sideBySide);
    expect(viewById("nope")).toBe(null);
  });

  it("an override says which answer fills a slot; the others fill the rest in order", () => {
    expect(fit(VIEWS.sideBySide, { given: true, steps: doubt }, { left: 1, right: 2 })).toEqual({
      ok: true, slots: { left: [1], right: [2], under: ["given", 0] },
    });
    expect(fit(VIEWS.sideBySide, { given: true, steps: doubt }, { right: 1 })).toEqual({
      ok: true, slots: { left: ["given"], right: [1], under: [0, 2] },
    });
  });

  it("refuses an override that names what is not there, or the same thing twice", () => {
    expect(fit(VIEWS.sideBySide, { given: false, steps: doubt }, { left: "given" }).ok).toBe(false);
    expect(fit(VIEWS.sideBySide, { given: true, steps: doubt }, { left: 9 }).ok).toBe(false);
    expect(fit(VIEWS.sideBySide, { given: true, steps: doubt }, { left: 0, right: 0 }).ok).toBe(false);
    expect(fit(VIEWS.sideBySide, { given: true, steps: doubt }, { nowhere: 0 }).ok).toBe(false);
  });
});

describe("a view arranged over a thread's text", () => {
  it("puts each prompt and its answer in its slot; the passage is shown, not typed; the last step is the result", () => {
    const a = arrange(VIEWS.sideBySide, { given: true, steps: doubt }, { given: "Overload is what holds me back most.", text: filled });
    expect(a.ok).toBe(true);
    expect(a.slots.map((s) => s.id)).toEqual(["left", "right", "under"]);
    expect(a.slots[0].items).toEqual([{ from: "given", prompt: "", text: "Overload is what holds me back most.", editable: false, result: false }]);
    expect(a.slots[1].items).toEqual([{ from: 0, prompt: "What I believe that goes against this is…", text: "Most days I don't start until the afternoon.", editable: true, result: false }]);
    expect(a.slots[2].items.map((i) => [i.from, i.result])).toEqual([[1, false], [2, true]]);
  });

  it("cannot be arranged when the text no longer holds the routine: the text itself is shown instead", () => {
    const a = arrange(VIEWS.sideBySide, { given: true, steps: doubt }, { given: "x", text: "I rewrote all of it." });
    expect(a).toEqual({ ok: false, reason: "The text no longer has this routine's headings." });
  });
});
