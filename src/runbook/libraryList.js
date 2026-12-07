// ---------------------------------------------------------------------------
// The shipped library as Routines shows it (its Library view): the routines
// that ship with the app (src/engine/libraryContent.ts), under their headings,
// found by name or by what each is for, and one routine's steps in plain words
// for the preview sheet. Read-only: a routine becomes the person's only by
// Copy (the store's copyFromLibrary). Pure.
//
// What only a branching decision leads to (`part-…`) is not listed: it is
// never offered on its own (as in callable.js), and comes with what leads to it.
// ---------------------------------------------------------------------------
import { library, libraryPreview, libraryRows, librarySections } from "../engine/library";
import { readRoutine } from "../engine/run";
import { say } from "./editorWords";

const fold = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
/** Revision 92: no braces on screen; a value is said by its plain words. */
const plain = (s) => String(s ?? "").replace(/\{([^{}]+)\}/g, (_, n) => `“${say(n)}”`);

/**
 * `[{ heading, rows: [{ id, name, heading, about, steps, yours? }] }]`: every shipped routine but the `part-…` ones, in
 * the library's order; `yours` is the person's routine of that name (its row opens theirs, nothing is copied). `query`
 * narrows by name or by what it is for; a heading left with none is left out.
 */
export function libraryList(data, query = "", lib = library()) {
  const q = fold(query).trim();
  const rows = libraryRows(data, lib)
    .filter((r) => !r.id.startsWith("part-"))
    .filter((r) => !q || fold(`${r.name} ${r.for}`).includes(q))
    .map((r) => ({
      id: r.id,
      name: r.name,
      heading: r.heading,
      about: r.for,
      steps: readRoutine(lib.data, r.id)?.items.length ?? 0,
      ...(r.yours && { yours: r.yours }),
    }));
  return librarySections(rows);
}

/** The routine's steps for the preview sheet, as `libraryPreview` gives them, in plain words. None for no such routine. */
export function libraryPreviewRows(id, lib = library()) {
  if (!readRoutine(lib.data, id)) return [];
  return libraryPreview(id, lib).map((r) => ({
    ...r,
    // (A for each's item is a bare name in the engine's words, "For each source · this in {source}": said plainly too.)
    words: r.kind === "each" ? r.words.replace(/^For each (.+?) in \{([^{}]+)\}$/, (_, item, list) => `For each ${say(item)} in “${say(list)}”`) : plain(r.words),
    ...(r.gives && { gives: say(r.gives) }),
    ...(r.with && { with: r.with.map(plain) }),
  }));
}
