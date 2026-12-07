// ---------------------------------------------------------------------------
// The routine editor's one vocabulary (Revision 92, after the ux-audit of
// 2026-12-06). A value has one name on screen: its plain words ("what matters",
// "latest draft", "steps"), in a step's sentence, on the Takes and Gives rows
// and in every sheet. The name stored underneath (a type such as `criterion`,
// or the person's own words) is never shown, and what a person types or taps
// in plain words is read back to it here. Pure.
// ---------------------------------------------------------------------------
import { isName, nameKey, parseWords, tidyName } from "../engine/values";
import { allTypes } from "../goals/vocabulary";
import { chipLabel } from "../goals/phrases";

/** A value as the editor says it. */
export const say = (name) => chipLabel(name);

/**
 * Lines (Revision 100) shows a name as the person wrote it; only a name with a qualifier (a library routine's "source ·
 * this", Revision 98: no qualifiers on screen) is said by its plain words. Display only: the stored name is unchanged.
 */
export const sayQualified = (name) => (String(name ?? "").includes(" · ") ? say(name) : name);

const bare = (s) => nameKey(tidyName(String(s ?? "")).replace(/^(my|the) /i, ""));

/**
 * The stored name for what was typed or tapped: a value already in the routine (`known`) by its name or its words,
 * then a type by its name or its words, else the person's own words as typed.
 */
export function nameFor(typed, known = []) {
  const t = tidyName(String(typed ?? ""));
  if (!t) return "";
  const key = bare(t);
  for (const n of known) if (nameKey(n) === nameKey(t) || bare(say(n)) === key) return n;
  for (const type of allTypes()) if (nameKey(type) === nameKey(t) || bare(say(type)) === key) return type;
  return t;
}

/** A step's words as stored: each value written in plain words between braces is read back to its name. */
export function written(text, known = []) {
  const words = String(text ?? "");
  let out = "";
  let at = 0;
  for (const p of parseWords(words)) {
    if (p.kind !== "name") continue;
    out += `${words.slice(at, p.start)}{${nameFor(p.name, known)}}`;
    at = p.end;
  }
  return out + words.slice(at);
}

/** A step's words for the screen, in parts: text, and each value by its plain words (`missing`: nothing gives it). */
export function wordParts(words, missing = []) {
  const gone = new Set(missing.map(nameKey));
  return parseWords(String(words ?? "")).map((p) => (p.kind === "name" ? { kind: "name", name: p.name, text: say(p.name), ...(gone.has(p.key) && { missing: true }) } : { kind: "text", text: p.text }));
}

/** A step's words as one plain line, no braces. */
export const plainWords = (words) => wordParts(words).map((p) => p.text).join("");

/** A step's words with one value's braces taken off: the step says the word, it no longer reads the value. */
export function unbraced(words, name) {
  const text = String(words ?? "");
  const key = nameKey(name);
  let out = "";
  let at = 0;
  for (const p of parseWords(text)) {
    if (p.kind !== "name" || p.key !== key) continue;
    out += text.slice(at, p.start) + p.name;
    at = p.end;
  }
  return out + text.slice(at);
}

/**
 * Names to offer by tap while one is typed: the routine's own (`offers`) first, then the types whose name or words
 * hold what is typed (two letters or more). Each `{ name, label }`; never one already typed out in full.
 */
export function suggestions(typed, offers = [], { limit = 6 } = {}) {
  const t = bare(typed);
  const out = [];
  const add = (name) => {
    if (out.length < limit && isName(name) && !out.some((o) => nameKey(o.name) === nameKey(name))) out.push({ name, label: say(name) });
  };
  for (const n of offers) if (!t || bare(say(n)).includes(t) || nameKey(n).includes(t)) add(n);
  if (t.length >= 2) for (const type of allTypes()) if (nameKey(type).includes(t) || bare(say(type)).includes(t)) add(type);
  return out.filter((o) => bare(o.label) !== t || nameKey(o.name) !== nameKey(tidyName(String(typed ?? ""))));
}
