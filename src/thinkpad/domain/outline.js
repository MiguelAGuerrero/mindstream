// ---------------------------------------------------------------------------
// The outline of a document (Revision 81). A synthesis gathers its evidence
// under the idea it wrote; the text stays a flat list of paragraphs, and
// `doc.groups` ({ ideaId: [evidence ideaIds] }) says which paragraphs are an
// idea's evidence. A group holds only while its evidence sits right after its
// idea (nested evidence after its own idea): anything else reads as a plain
// paragraph, so an edit can break a group but never lose text. Pure.
// ---------------------------------------------------------------------------

/**
 * The document as an outline, in text order:
 *   [{ id, text, depth, parentId, size }]  — size = how many paragraphs are under it.
 */
export function outlineOf(ideas, groups) {
  const list = (ideas ?? []).filter((i) => (i?.text ?? "").trim());
  const map = groups && typeof groups === "object" ? groups : {};
  const out = [];
  const placed = new Set();
  function take(i, depth, parentId) {
    const idea = list[i];
    placed.add(idea.id);
    const at = out.length;
    out.push({ id: idea.id, text: idea.text, depth, parentId, size: 0 });
    const evidence = new Set((Array.isArray(map[idea.id]) ? map[idea.id] : []).filter((id) => !placed.has(id)));
    let j = i + 1;
    while (j < list.length && evidence.has(list[j].id)) {
      evidence.delete(list[j].id);
      j = take(j, depth + 1, idea.id);
    }
    out[at].size = out.length - at - 1;
    return j;
  }
  let i = 0;
  while (i < list.length) i = take(i, 0, null);
  return out;
}

/** Top-level paragraphs, each with the outline entries under it: [{ id, text, under }]. */
export function topUnits(ideas, groups) {
  const out = outlineOf(ideas, groups);
  const units = [];
  out.forEach((e, i) => {
    if (e.depth === 0) units.push({ id: e.id, text: e.text, under: out.slice(i + 1, i + 1 + e.size) });
  });
  return units;
}

/** Groups kept to what the outline actually shows (for storage after a change). */
export function liveGroups(ideas, groups) {
  const next = {};
  for (const e of outlineOf(ideas, groups)) {
    if (e.parentId) (next[e.parentId] ??= []).push(e.id);
  }
  return next;
}
