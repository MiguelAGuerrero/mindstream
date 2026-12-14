// ---------------------------------------------------------------------------
// The lines editor's view of the text as typed (roadmap Revision 100): where
// each name stands and how it is read (written here, used, a problem), which
// lines have a problem, and what Enter writes. Pure, read from readNotation,
// so the editor marks exactly what Save would write.
// ---------------------------------------------------------------------------
import { readNotation } from "./notation";
import { verbSpan } from "../engine/verbs";
import { keepLinesAs } from "./fromSteps";

const tidy = (s) => String(s ?? "").trim().replace(/\s+/g, " ");

/**
 * The marks over the text as typed: `{ marks: [{ from, to, kind }], problems: [{ line, text, blocking }] }`, `kind`
 * "declared" | "used" | "problem", offsets into `text` (a name in braces is marked with its braces), `line` 0-based.
 * `options` are readNotation's.
 */
export function marksOf(text, options) {
  const src = String(text ?? "").replace(/\r\n?/g, "\n");
  const read = readNotation(src, options);
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === "\n") starts.push(i + 1);
  const marks = [];
  for (const line of read.lines) {
    const from = starts[line.n];
    const raw = src.slice(from, line.n + 1 < starts.length ? starts[line.n + 1] - 1 : src.length);
    let cursor = 0;
    for (const p of line.parts) {
      if (p.kind === "text") continue;
      const want = p.kind === "problem" && p.text === "{}" ? "" : tidy(p.text).toLowerCase();
      // The next name in braces that says it, else the word itself (a loop's "For every chunk:").
      const braces = /\{[^{}]*\}/g;
      braces.lastIndex = cursor;
      let hit = null;
      for (let m = braces.exec(raw); m; m = braces.exec(raw)) {
        if (tidy(m[0].slice(1, -1)).toLowerCase() === want) {
          hit = [m.index, m.index + m[0].length];
          break;
        }
      }
      if (!hit && want) {
        const k = raw.toLowerCase().indexOf(want, cursor);
        if (k >= 0) hit = [k, k + want.length];
      }
      if (!hit) continue;
      marks.push({ from: from + hit[0], to: from + hit[1], kind: p.kind });
      cursor = hit[1];
    }
  }
  // Revision 120: the verb of a plain step a routine does (`verbs(words)` answers those routines), marked "verb"; so is
  // the verb of a step with lines under it that can be kept as how the verb is done (keepLinesAs), routine or none.
  if (typeof options?.verbs === "function") {
    for (const line of read.lines) {
      if (line.kind !== "step") continue;
      const from = starts[line.n];
      const raw = src.slice(from, line.n + 1 < starts.length ? starts[line.n + 1] - 1 : src.length);
      const doers = options.verbs(raw.trim());
      const at = verbSpan(raw, doers.map((d) => d.words));
      if (at && (doers.length || keepLinesAs(src, line.n + 1))) marks.push({ from: from + at.start, to: from + at.end, kind: "verb" });
    }
    marks.sort((a, b) => a.from - b.from);
  }
  return { marks, problems: read.problems.map((p) => ({ line: p.n, text: p.text, blocking: p.blocking })) };
}

/** Whether a line, alone, opens lines under it: a loop line ("For every chunk:"), or at the top a "To …:" line. */
const isLoopLine = (line) => {
  const kind = readNotation(`${line.trim()}\n  x`, { inline: true }).lines[0]?.kind;
  return kind === "each" || kind === "any" || (kind === "def" && !/^[ \t]/.test(line));
};

/** What Enter writes at `pos`: a new line at the same indent, one level in after a loop line ended there. */
/**
 * A whole line put in at the caret (pos): into the caret's line when it is blank (its indent kept), else as a new line
 * after it at the same indent. Returns the text and where the caret goes (the end of the line put in).
 */
export function lineInto(text, pos, line) {
  const v = String(text ?? "");
  const start = v.lastIndexOf("\n", pos - 1) + 1;
  const endAt = v.indexOf("\n", pos);
  const end = endAt < 0 ? v.length : endAt;
  const here = v.slice(start, end);
  const lead = /^[ \t]*/.exec(here)[0];
  if (!here.trim()) {
    const at = start + lead.length;
    return { text: `${v.slice(0, at)}${line}${v.slice(end)}`, caret: at + line.length };
  }
  const put = `\n${lead}${line}`;
  return { text: `${v.slice(0, end)}${put}${v.slice(end)}`, caret: end + put.length };
}

export function newLineAt(text, pos) {
  const v = String(text ?? "");
  const start = v.lastIndexOf("\n", pos - 1) + 1;
  const endAt = v.indexOf("\n", pos);
  const line = v.slice(start, endAt < 0 ? v.length : endAt);
  const lead = /^[ \t]*/.exec(line)[0];
  const before = v.slice(start, pos);
  const deeper = before.trim() && !v.slice(pos, endAt < 0 ? v.length : endAt).trim() && isLoopLine(before);
  return `\n${lead.slice(0, Math.min(lead.length, before.length))}${deeper ? "  " : ""}`;
}
