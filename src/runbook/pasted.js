// ---------------------------------------------------------------------------
// Steps pasted in from somewhere else read as a routine's lines. The usual
// source is an agent's answer, written in another app and copied here: a
// numbered or bulleted list, bold words, a heading for its name, and a line
// of talk before and after. This app has no agent of its own (the person
// pastes the text; nothing here asks one).
//
//   fromPasted(text)   { name, lines }: the name (a heading, "Routine: …" or a
//                      bold line alone, before the steps) and the steps as
//                      lines (src/runbook/notation.js), one a line, two
//                      spaces a level under "For every …:" and "To …:"
//   appendLines(a, b)  Add steps: b after the last line of a
//   cleanPaste(text)   the same lines, for a paste into the lines editor; a
//                      paste with no list, heading or marks is left as it is
//   AGENT_FORMAT       what to tell an agent so its answer pastes cleanly
//
// What is dropped: list numbers and bullets, checkboxes, "Step 2:", bold and
// code marks, code fences, section headings, and, when the steps are a list,
// any line that is neither a list item nor in the lines' own words (Takes,
// Gives, For every, To …:). Braced names ({book}) are kept as written. Only a
// "For every …:" or "To …:" line has lines under it here, so smaller steps
// under a plain step are brought to its level and follow it.
// Pure: no clock, no DOM.
// ---------------------------------------------------------------------------
import { isNotationLine, opensLines } from "./notation";

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^\s*#{1,6}\s+(.*?)\s*#*\s*$/;
const ITEM = /^(\s*)(?:[-*+•▪◦‣–]|\d{1,3}[.)]|[a-zA-Z][.)])\s+(?:\[[ xX]\]\s+)?(.*)$/;
const NAMED = /^(?:routine|workflow|name|title)\s*:\s*(.+)$/i;
const BOLD_ALONE = /^\s*(\*\*|__)(.+?)\1\s*:?\s*$/;

/** The marks around words dropped: bold, italic underscores, code ticks, "Step 2:" in front, a line break's spaces. */
function clean(words) {
  return String(words)
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s*step\s+\d+\s*[:.)–-]\s*/i, "")
    .replace(/\s+$/, "");
}
const nameFrom = (words) => clean(words).replace(NAMED, "$1").replace(/\s*:\s*$/, "").trim();

/** How far a line is indented: a space counts one, a tab two. */
const widthOf = (s) => [...s].reduce((w, c) => w + (c === "\t" ? 2 : 1), 0);

/** The pasted lines, each { kind: "item" | "plain" | "heading" | "blank", width, text }, fences dropped. */
function scan(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => !FENCE.test(line))
    .map((line) => {
      if (!line.trim()) return { kind: "blank" };
      const h = HEADING.exec(line);
      if (h) return { kind: "heading", text: h[1] };
      const i = ITEM.exec(line);
      if (i && i[2].trim()) return { kind: "item", width: widthOf(i[1]), text: clean(i[2]).trim() };
      const lead = /^\s*/.exec(line)[0];
      return { kind: "plain", width: widthOf(lead), text: clean(line).trim(), bold: BOLD_ALONE.exec(line) };
    });
}

/** Levels read against the lines above, as the lines editor reads them; then only a loop or a "To" line has lines under it. */
function levelled(kept) {
  const open = [{ width: 0, level: 0 }];
  const out = kept.map((s) => {
    while (open.length > 1 && s.width < open[open.length - 1].width) open.pop();
    const top = open[open.length - 1];
    if (s.width === top.width || s.width < top.width) return { ...s, level: top.level };
    open.push({ width: s.width, level: top.level + 1 });
    return { ...s, level: top.level + 1 };
  });
  for (let k = 0; k < out.length; k++) {
    const prev = out[k - 1];
    const max = prev ? prev.level + (opensLines(prev.text, prev.level === 0) ? 1 : 0) : 0;
    if (out[k].level > max) out[k].level = max;
  }
  return out;
}

/** Pasted text read as a routine: its name, if it gives one, and its steps as lines. */
export function fromPasted(text) {
  const rows = scan(text);
  const firstItem = rows.findIndex((r) => r.kind === "item");
  const listed = firstItem >= 0;

  // The name: the first heading, unless headings come between the steps (then they are sections); else "Routine: …"
  // or a bold line alone, before the steps.
  let name = "";
  const headings = rows.map((r, k) => (r.kind === "heading" ? k : -1)).filter((k) => k >= 0);
  const sections = listed && headings.some((k) => k > firstItem);
  if (headings.length && !sections && (!listed || headings[0] < firstItem)) name = nameFrom(rows[headings[0]].text);
  if (!name) {
    const before = listed ? rows.slice(0, firstItem) : rows.filter((x) => x.kind !== "blank").slice(0, 1);
    const r = before.find((x) => x.kind === "plain" && (NAMED.test(x.text) || x.bold));
    if (r) {
      name = nameFrom(r.bold ? r.bold[2] : r.text);
      r.kind = "name";
    }
  }

  let kept;
  if (listed) {
    // A list: its items, and lines in the lines' own words; everything else is talk around it.
    kept = rows.filter((r) => r.kind === "item" || (r.kind === "plain" && isNotationLine(r.text)));
  } else {
    // No list: every line is a step, but for an introduction (a first paragraph ending in a colon) and a name.
    kept = rows.filter((r) => r.kind === "plain");
    const firstBlank = rows.findIndex((r) => r.kind === "blank");
    const intro = firstBlank > 0 ? rows.slice(0, firstBlank).filter((r) => r.kind === "plain") : [];
    const last = intro[intro.length - 1];
    if (last && kept.length > intro.length && /:\s*$/.test(last.text) && !intro.some((r) => isNotationLine(r.text))) {
      kept = kept.filter((r) => !intro.includes(r));
    }
  }
  return { name, lines: levelled(kept).map((s) => `${"  ".repeat(s.level)}${s.text}`).join("\n") };
}

/** A paste into the lines editor: cleaned as above when it has a list, a heading or marks; plain lines are left as they are. */
export function cleanPaste(text) {
  const t = String(text ?? "");
  const marked = t.split(/\r?\n|\r/).some((l) => ITEM.test(l) || HEADING.test(l) || FENCE.test(l) || /\*\*|__|`/.test(l));
  if (!marked) return t;
  const { lines } = fromPasted(t);
  if (!lines) return t;
  // The line breaks around what was pasted, kept: pasted after a line, it lands on a line of its own.
  const breaks = (space) => space.replace(/[^\n]/g, "");
  return `${breaks(/^\s*/.exec(t)[0])}${lines}${breaks(/\s*$/.exec(t)[0])}`;
}

/** Add steps: the pasted lines after the last line written, with no blank line between. */
export function appendLines(existing, added) {
  const before = String(existing ?? "").replace(/\s+$/, "");
  const more = String(added ?? "").replace(/^\n+|\s+$/g, "");
  return before && more ? `${before}\n${more}` : before || more;
}

export const AGENT_EXAMPLE = [
  "# Weekly review",
  "Takes {week}",
  "1. List the {projects} that moved in {week}",
  "2. For every project:",
  "   - Write its {next step}",
  "3. Pick the {focus} for next week from the {next steps}",
  "Gives {focus}",
].join("\n");

/** Instructions for an agent, so the routine it writes pastes into Mindstream as it is meant. */
export const AGENT_FORMAT = `Write this as a routine I can paste into my app, Mindstream. Use exactly this format and nothing else (no introduction, no notes after):

- The first line is "# " and the routine's name.
- Then one step per line: a short instruction that starts with a verb. Numbering them is fine.
- When a step makes something a later step uses, put its name in curly braces the first time it appears: "List the {options}". Later steps use the same braces: "Pick one of the {options}". Use a plural for a list.
- To repeat steps for each item of a list, write "For every option:" (the singular of the list's name) and indent the steps under it. Inside, the item is "{option}". After the loop, the plural ("the {notes}") means everything the loop wrote.
- If the routine needs something given at the start, put "Takes {name}" right after the name line.
- The routine hands back the last thing it writes; to say otherwise, end with "Gives {name}".
- Only a "For every …:" line, or a "To …:" line, has lines indented under it. A "To check a {source}:" line with steps indented under it defines a smaller routine; a later step that says the same words ("Check the {article}") runs it.
- Keep it to the steps a person does, in order.

Example:

${AGENT_EXAMPLE}`;
