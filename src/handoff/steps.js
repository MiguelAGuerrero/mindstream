// ---------------------------------------------------------------------------
// Step — one prompt in an ordered list of prompts, the shape every tool
// exchanges (roadmap §4.2; capture-templates-proposal §3.1, §9).
//
//   { prompt, produces, expects?, options? }
//   produces: "text" | "action"   what doing the step yields (default "text").
//                                 ThinkPad takes a list only if every step
//                                 produces text; the runner takes any.
//   expects:  "decide"            the step resolves to a decision (§7 "Call").
//                                 Renamed from "call" (slice 3 of the runbook
//                                 merge), since the engine's "call" is a step
//                                 that runs another routine. Readers accept
//                                 both names; writers write only "decide".
//   options:  string[]            for a call, the outputs to choose from.
//                                 Empty or absent → a short free answer.
//   gives:    string              a short name for what the step gives ("The
//                                 claim"); absent → it is known by its prompt.
//   optionsFrom: number           the step is a choice from a list the person
//                                 wrote: the lines of that earlier step's
//                                 answer are the options (Revision 79).
//   takes:    ("given" | number)[] what the step works on: what the routine
//                                 was given, or the output of an earlier step
//                                 (by index). Absent → the step before it, or
//                                 what was given for the first (Revision 79).
//
// A tool that doesn't know `expects` / `options` still reads the step as a
// plain prompt, so the list always renders as numbered text.
//
// Read leniently: a bare string is { prompt }, and the earlier shape
// { title, decision: { options } } and { expects: "call" } are read as
// { prompt, expects: "decide", options }.
// Pure data: no Vue, no store. Tools import this; never each other.
// ---------------------------------------------------------------------------
export const MAX_STEPS = 12;
/** The decision marker written now. */
export const DECIDE = "decide";
/** The names a decision marker is read under: the current one, and the one written before slice 3. */
const DECISION_MARKERS = Object.freeze([DECIDE, "call"]);
export const MAX_OPTIONS = 6;
export const PRODUCES = Object.freeze(["text", "action"]);
const MAX_PROMPT = 200;
const MAX_GIVES = 80;
/** What a step may take from outside its routine: the text the routine was called on. */
export const GIVEN = "given";
/** In a step's breakdown: choose from what the step being broken down chooses from. */
export const CALLER = "caller";
/** How deep a step's breakdown may itself be broken down. */
const MAX_DEPTH = 3;
const MAX_OPTION = 80;

function oneLine(value, max) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

/** Clean, de-duplicated (case-insensitive) options, capped. */
export function cleanOptions(options) {
  const seen = new Set();
  return (Array.isArray(options) ? options : [])
    .map((o) => oneLine(o, MAX_OPTION))
    .filter((o) => o && !seen.has(o.toLowerCase()) && seen.add(o.toLowerCase()))
    .slice(0, MAX_OPTIONS);
}

/** A canonical step, or null without a usable prompt. */
export function cleanStep(step, depth = 0) {
  const raw = typeof step === "string" ? { prompt: step } : step;
  if (!raw || typeof raw !== "object") return null;
  const prompt = oneLine(raw.prompt ?? raw.title, MAX_PROMPT);
  if (!prompt) return null;
  const out = { prompt, produces: raw.produces === "action" ? "action" : "text" };
  const legacyDecision = raw.decision && typeof raw.decision === "object" ? raw.decision : null;
  if (DECISION_MARKERS.includes(raw.expects) || legacyDecision) {
    out.expects = DECIDE;
    const options = cleanOptions(raw.options ?? legacyDecision?.options);
    if (options.length) out.options = options;
  }
  const gives = oneLine(raw.gives, MAX_GIVES);
  if (gives) out.gives = gives;
  if (Array.isArray(raw.takes)) {
    const takes = [...new Set(raw.takes.filter((t) => t === GIVEN || (Number.isInteger(t) && t >= 0)))];
    out.takes = takes;
  }
  if (Number.isInteger(raw.optionsFrom) && raw.optionsFrom >= 0) out.optionsFrom = raw.optionsFrom;
  // A step of a breakdown that chooses from what the step it breaks down chooses from (filled in when it is called).
  else if (raw.optionsFrom === CALLER) out.optionsFrom = CALLER;
  if (Array.isArray(raw.choices)) {
    const choices = raw.choices.map((c) => oneLine(c, MAX_PROMPT)).filter(Boolean).slice(0, MAX_STEPS);
    if (choices.length) out.choices = choices;
  }
  // Its own breakdown: the practice behind the step, written out as steps of its own (each may have one too).
  if (Array.isArray(raw.how) && depth < MAX_DEPTH) {
    const how = raw.how.map((s) => cleanStep(s, depth + 1)).filter(Boolean).slice(0, MAX_STEPS);
    if (how.length) out.how = how;
  }
  return out;
}

/** An ordered list of canonical steps: unusable entries dropped, capped. */
export function cleanSteps(steps) {
  if (!Array.isArray(steps)) return [];
  return steps.map((s) => cleanStep(s)).filter(Boolean).slice(0, MAX_STEPS);
}

/** True when finishing this step means making a call (choosing an output). */
export function isDecision(step) {
  return DECISION_MARKERS.includes(step?.expects);
}

/** The outputs a decision step offers ([] = a free answer). */
export function stepOptions(step) {
  return isDecision(step) && Array.isArray(step.options) ? step.options : [];
}

/** True when every step produces text (what ThinkPad can take). */
export function allProduceText(steps) {
  return Array.isArray(steps) && steps.every((s) => s?.produces !== "action");
}

/**
 * Indented lines as an ordered list of prompts (Revision 124: steps written in the steps editor, sent between tools):
 * each line a prompt, the lines indented under it its own steps (`how`). Indentation is read against the lines above:
 * further in than the line above is one level in; back to an earlier indent is that level. List markers ("1.", "-")
 * are dropped. Capped as cleanSteps caps.
 * @param {string} text
 */
export function stepsOfLines(text) {
  const MARK = /^(?:\d+[.)]|[-*•])\s+/;
  const root = [];
  const stack = [{ indent: -1, steps: root }];
  for (const raw of String(text ?? "").replace(/\t/g, "  ").split(/\r?\n/)) {
    const words = raw.trim().replace(MARK, "");
    if (!words) continue;
    const indent = raw.length - raw.trimStart().length;
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const step = { prompt: words };
    stack[stack.length - 1].steps.push(step);
    step.how = [];
    stack.push({ indent, steps: step.how });
  }
  const bare = (steps) => steps.map(({ how, ...s }) => (how.length ? { ...s, how: bare(how) } : s));
  return cleanSteps(bare(root));
}

/** An ordered list of prompts as indented lines, two spaces a level (the inverse of stepsOfLines). */
export function linesOfSteps(steps, depth = 0) {
  return (Array.isArray(steps) ? steps : [])
    .flatMap((s) => {
      const prompt = typeof s === "string" ? s : s?.prompt;
      if (typeof prompt !== "string" || !prompt.trim()) return [];
      return [`${"  ".repeat(depth)}${prompt.trim()}`, ...(s?.how ? [linesOfSteps(s.how, depth + 1)] : [])];
    })
    .filter(Boolean)
    .join("\n");
}
