// ---------------------------------------------------------------------------
// A routine as text (roadmap Revision 79; capture-templates decisions 13, 19).
//
// The text is the source of truth for a routine worked in a document: each
// step's prompt is a "# " heading and the answer is what is written under it.
// A view reads that text into answers and writes answers back as text, so
// nothing is kept anywhere else. A decision step lists its options on a
// "Choose: …" line, which is not part of the answer.
//
// Tool-neutral and pure: no Vue, no store, no clock, no ids.
// ---------------------------------------------------------------------------
import { isDecision } from "../handoff/steps.js";

function oneLine(value) {
  return String(value ?? "").replace(/^\s*#+\s*/, "").replace(/\s+/g, " ").trim();
}

const headingOf = (step) => {
  const prompt = oneLine(step?.prompt);
  return prompt ? `# ${prompt}` : "";
};

/** The "Choose: a / b" line of a decision step with options; "" for any other step. */
function chooseLine(step) {
  const options = Array.isArray(step?.options) ? step.options.map(oneLine).filter(Boolean) : [];
  return isDecision(step) && options.length ? `Choose: ${options.join(" / ")}` : "";
}

/** The steps that have a prompt, each with its heading: a step without one takes no part in the text. */
function headed(steps) {
  return (Array.isArray(steps) ? steps : []).map((step, index) => ({ step, index, heading: headingOf(step) })).filter((s) => s.heading);
}

/** A routine written as text: what came before it, then each prompt as a heading with its answer under it. */
export function writeRoutineText(steps, answers = [], before = "") {
  const blocks = [];
  const lead = String(before ?? "").trim();
  if (lead) blocks.push(lead);
  for (const { step, index, heading } of headed(steps)) {
    blocks.push(heading);
    const choose = chooseLine(step);
    if (choose) blocks.push(choose);
    const answer = String(answers?.[index] ?? "").trim();
    if (answer) blocks.push(answer);
  }
  return blocks.join("\n\n");
}

/**
 * Read a text as this routine: `{ matched, before, answers }`, one answer per step (by the step's index). `matched`
 * is false when the text does not hold every step's heading, in order; then there are no answers to give.
 */
export function readRoutineText(text, steps) {
  const source = typeof text === "string" ? text : "";
  const all = Array.isArray(steps) ? steps : [];
  const wanted = headed(all);
  const answers = all.map(() => "");
  const lines = source.split("\n");
  const at = [];
  let from = 0;
  for (const { heading } of wanted) {
    let found = -1;
    for (let i = from; i < lines.length; i += 1) {
      if (/^\s*#/.test(lines[i]) && `# ${oneLine(lines[i])}` === heading) { found = i; break; }
    }
    if (found < 0) return { matched: false, before: source.trim(), answers };
    at.push(found);
    from = found + 1;
  }
  wanted.forEach(({ step, index }, n) => {
    const end = n + 1 < at.length ? at[n + 1] : lines.length;
    let body = lines.slice(at[n] + 1, end).join("\n").trim();
    const choose = chooseLine(step);
    if (choose && body.split("\n")[0].trim() === choose) body = body.split("\n").slice(1).join("\n").trim();
    answers[index] = body;
  });
  const before = at.length ? lines.slice(0, at[0]).join("\n").trim() : source.trim();
  return { matched: true, before, answers };
}

/** The text with one step's answer changed. The same text back when nothing changes or the text is not this routine. */
export function setAnswer(text, steps, index, answer) {
  const read = readRoutineText(text, steps);
  if (!read.matched || !Number.isInteger(index) || index < 0 || index >= read.answers.length) return text;
  const next = String(answer ?? "").trim();
  if (read.answers[index] === next) return text;
  const answers = read.answers.slice();
  answers[index] = next;
  return writeRoutineText(steps, answers, read.before);
}

/**
 * Where a step's answer sits in the text: `{ start, end }` character offsets of the answer as written (trimmed), or
 * null when the text is not this routine or the step has no answer.
 */
export function answerRange(text, steps, index) {
  const source = typeof text === "string" ? text : "";
  const read = readRoutineText(source, steps);
  const answer = read.matched ? read.answers[index] : "";
  if (!answer) return null;
  const wanted = headed(steps);
  const n = wanted.findIndex((w) => w.index === index);
  if (n < 0) return null;
  // Walk the headings in order, as the reader does, to the one this step is under.
  let from = 0;
  for (let k = 0; k <= n; k += 1) {
    const lineStart = (() => {
      let pos = from;
      while (pos <= source.length) {
        const nl = source.indexOf("\n", pos);
        const line = source.slice(pos, nl < 0 ? source.length : nl);
        if (/^\s*#/.test(line) && `# ${oneLine(line)}` === wanted[k].heading) return pos;
        if (nl < 0) return -1;
        pos = nl + 1;
      }
      return -1;
    })();
    if (lineStart < 0) return null;
    const nl = source.indexOf("\n", lineStart);
    from = nl < 0 ? source.length : nl + 1;
  }
  const start = source.indexOf(answer, from);
  return start < 0 ? null : { start, end: start + answer.length };
}

/** The result of a routine worked in this text: its last step's answer ("" when there is none yet). */
export function resultOf(text, steps) {
  const wanted = headed(steps);
  if (!wanted.length) return "";
  const read = readRoutineText(text, steps);
  return read.matched ? read.answers[wanted[wanted.length - 1].index] : "";
}
