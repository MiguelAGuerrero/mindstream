// Writing straight through a run in Focus's Document view (Revision 109, Miguel: "I can just write as normal"). A
// switch (Revision 111, off by default): off, Enter and Backspace are only typing and Next is pressed to go on.
// What a key press at the step the run is on does, read from the step (runViews.runCard) and the field being typed in.
// Pure: the page does what this says. Enter goes on where going on needs nothing but writing; it never passes a
// decision, a wait, a part to pick, a step broken down being closed ("Done with …"), or a step that asks for more
// first. At the run's last step it opens the review, where the run is ended by a press (Confirm), never by a key.
// Backspace in an empty first field goes back one step, once per press (a held key never runs back through the run).

import { singularOf } from "../../engine/values";

/**
 * Whether a field is read one a line: a list a For every goes through, or a value named as a plural ("chapters",
 * "main ideas"). Anything else keeps its line breaks as one text.
 */
export function isListField(field) {
  if (field?.list) return true;
  const last = String(field?.name ?? "").trim().split(/\s+/).pop() ?? "";
  return !!last && singularOf(last) !== undefined;
}

/** Lines typed in a list field, as its items: one a line, a leading "- " or "• " dropped, blank lines left out. */
export function itemsOf(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-•*]\s+)/, "").trim())
    .filter(Boolean);
}

/** How what is typed is read, said under it. */
export function readingOf(field, text) {
  if (isListField(field)) {
    const n = itemsOf(text).length;
    return n ? `Read as a list of ${n} · one a line` : "A list · one a line";
  }
  return String(text ?? "").trim() ? "Read as text" : "";
}

/** Whether Next, pressed now, would go on by writing alone: "next", "review" (the press that ends the run), or "none". */
export function goesOn(card) {
  if (!card || card.returned) return "none";
  if (card.decision?.options?.length) return "none";
  if (card.nextOwes?.length) return "none";
  if (card.next === "next") return "next";
  if (card.next === "done") return "review";
  return "none";
}

/**
 * A key press in a field at the step, with write straight through on (`flow`, default true): `{ key, shift, repeat, composing }`, the field (`{ list }`), its place among the
 * step's fields (`index`, `count`), what it holds (`text`) and where the caret is (`atStart`, `atEnd`).
 * Says "next", "review", "back", "field" (on to the step's next field), "none" (swallow the key) or "type" (the key
 * does what it does in any text).
 */
export function keyAt(card, { flow = true, key, shift = false, repeat = false, composing = false, field = {}, index = 0, count = 1, text = "", atStart = false, atEnd = false } = {}) {
  if (!flow || composing) return "type";
  if (key === "Backspace") {
    return !repeat && text === "" && atStart && index === 0 && card?.canBack ? "back" : "type";
  }
  if (key !== "Enter" || shift) return "type";
  if (isListField(field)) {
    // Enter starts the next item; on an empty last line it ends the list.
    const lastEmpty = text === "" || /\n[ \t]*$/.test(text);
    if (!atEnd || !lastEmpty) return "type";
    if (!itemsOf(text).length) return "none";
  } else if (!String(text).trim()) {
    return "none";
  }
  if (index < count - 1) return "field";
  const on = goesOn(card);
  return on === "none" ? "none" : on;
}
