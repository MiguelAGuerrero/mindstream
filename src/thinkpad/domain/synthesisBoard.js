// ---------------------------------------------------------------------------
// The synthesis board (Revision 52) — a view of a synthesis thread's text.
//
// Nothing new is stored for it: the thread's text stays the source of truth.
// A paragraph starting with "# " is a theme; a paragraph that a quote
// annotation covers is a quote (a snapshot of a draft paragraph); any other
// paragraph is a line the person wrote (a connection, a note). The board reads
// that text into groups and writes groups back as text. Pure: no clock, no ids.
// ---------------------------------------------------------------------------

import { ideaRanges } from "./ideas";

const THEME = /^#\s+/;

/** Paragraphs of a text with their absolute offsets. */
export function paragraphsOf(text) {
  const out = [];
  const source = typeof text === "string" ? text : "";
  const re = /[^\n]+(?:\n(?!\n)[^\n]*)*/g;
  let m;
  while ((m = re.exec(source))) {
    const raw = m[0];
    const lead = raw.length - raw.trimStart().length;
    const body = raw.trim();
    if (body) out.push({ start: m.index + lead, end: m.index + lead + body.length, text: body });
  }
  return out;
}

/**
 * Read a synthesis doc into a board:
 *   { loose: Item[], themes: [{ name, items: Item[] }] }
 *   Item = { kind: "quote", annotationId, text, sourceId } | { kind: "line", text }
 * `loose` holds what comes before the first theme.
 */
export function readBoard(doc) {
  const text = doc?.text ?? "";
  const quotes = (doc?.annotations ?? []).filter((a) => a?.link?.quote && !a.lost);
  const board = { loose: [], themes: [] };
  let into = board.loose;
  for (const p of paragraphsOf(text)) {
    if (THEME.test(p.text)) {
      const theme = { name: p.text.replace(THEME, "").trim(), items: [] };
      board.themes.push(theme);
      into = theme.items;
      continue;
    }
    const q = quotes.find((a) => a.selectionStart >= p.start && a.selectionEnd <= p.end && a.selectedText && p.text === a.selectedText);
    into.push(q
      ? { kind: "quote", annotationId: q.id, text: p.text, sourceId: q.link.ideaId ?? null }
      : { kind: "line", text: p.text });
  }
  return board;
}

/** Write a board back as text: themes as "# name", items as paragraphs. */
export function boardText(board) {
  const parts = [];
  for (const it of board?.loose ?? []) if (it.text?.trim()) parts.push(it.text.trim());
  for (const t of board?.themes ?? []) {
    parts.push(`# ${(t.name ?? "").trim() || "Theme"}`);
    for (const it of t.items ?? []) if (it.text?.trim()) parts.push(it.text.trim());
  }
  return parts.join("\n\n");
}

/** Every item of a board in text order (loose first, then each theme's). */
export function boardItems(board) {
  return [...(board?.loose ?? []), ...(board?.themes ?? []).flatMap((t) => t.items ?? [])];
}

/** How many times each source paragraph is quoted on the board: Map(sourceId → n). */
export function quoteCounts(board) {
  const counts = new Map();
  for (const it of boardItems(board)) {
    if (it.kind === "quote" && it.sourceId) counts.set(it.sourceId, (counts.get(it.sourceId) ?? 0) + 1);
  }
  return counts;
}

// ── edits: each returns a new board ──

const clone = (b) => ({ loose: [...(b?.loose ?? [])], themes: (b?.themes ?? []).map((t) => ({ ...t, items: [...t.items] })) });

/** Quote a source paragraph under a theme (index), or under a new theme when `newTheme` is given. */
export function placeQuote(board, { source, themeIndex = null, newTheme = null }) {
  const next = clone(board);
  const item = { kind: "quote", annotationId: null, text: source.text, sourceId: source.id };
  if (newTheme !== null) next.themes.push({ name: newTheme, items: [item] });
  else if (next.themes[themeIndex]) next.themes[themeIndex].items.push(item);
  else next.loose.push(item);
  return next;
}

/** Add a written line (a connection) under a theme. */
export function addLine(board, { themeIndex, text }) {
  const words = (text ?? "").trim();
  if (!words || !board?.themes?.[themeIndex]) return board;
  const next = clone(board);
  next.themes[themeIndex].items.push({ kind: "line", text: words });
  return next;
}

export function renameTheme(board, { themeIndex, name }) {
  if (!board?.themes?.[themeIndex]) return board;
  const next = clone(board);
  next.themes[themeIndex].name = (name ?? "").trim() || "Theme";
  return next;
}

/** Take one item off the board (a quote stops being quoted there). */
export function removeItem(board, { themeIndex = null, itemIndex }) {
  const next = clone(board);
  const list = themeIndex === null ? next.loose : next.themes[themeIndex]?.items;
  if (!list || !list[itemIndex]) return board;
  list.splice(itemIndex, 1);
  return next;
}

/** Remove a theme; its items stay on the board, moved to the theme before it (or loose). */
export function removeTheme(board, { themeIndex }) {
  if (!board?.themes?.[themeIndex]) return board;
  const next = clone(board);
  const [gone] = next.themes.splice(themeIndex, 1);
  const into = themeIndex > 0 ? next.themes[themeIndex - 1].items : next.loose;
  into.push(...gone.items);
  return next;
}

/**
 * The material a synthesis works from (the board's tray): each paragraph of
 * the level's draft, and each passage inside a paragraph that has a move on it
 * (a question, an expand, a flag), so a few marked words can be quoted alone.
 *   [{ key, sourceId, text, tag }]  — sourceId is the paragraph's id.
 */
export function boardMaterial(levelDoc, { synthesisAnnotationId = null } = {}) {
  const ideas = (levelDoc?.frozenIdeas ?? levelDoc?.ideas ?? []).filter((i) => (i.text ?? "").trim());
  const ranges = ideaRanges(ideas);
  const out = [];
  for (const r of ranges) {
    out.push({ key: `p:${r.id}`, sourceId: r.id, text: r.text.trim(), tag: null });
    const marks = (levelDoc?.annotations ?? []).filter((a) =>
      a && a.id !== synthesisAnnotationId && !a.synthesis && !a.link && a.hidden !== true && !a.lost
      && typeof a.selectedText === "string" && a.selectedText.trim()
      && a.selectionStart >= r.start && a.selectionEnd <= r.end
      && a.selectedText.trim() !== r.text.trim());
    for (const a of marks.sort((x, y) => x.selectionStart - y.selectionStart)) {
      out.push({ key: `s:${a.id}`, sourceId: r.id, text: a.selectedText.trim(), tag: a.tag ?? (a.needsSource ? "source" : null) });
    }
  }
  return out;
}

/** How many times each piece of material is quoted on the board: Map(text → n). */
export function quotedTimes(board) {
  const counts = new Map();
  for (const it of boardItems(board)) if (it.kind === "quote") counts.set(it.text, (counts.get(it.text) ?? 0) + 1);
  return counts;
}
