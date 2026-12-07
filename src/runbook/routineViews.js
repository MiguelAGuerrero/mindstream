// ---------------------------------------------------------------------------
// What the routine library (Workflows) reads from the runbook's data (slice 4):
// pure functions of the engine's `Data`, in the shapes the library's list, its
// picker and the routine editor draw. They read through the engine's own
// selectors (`planView`, places) and routineMeta.js, and never write.
// ---------------------------------------------------------------------------
import { callIO, isRef, outOf, openRuns, readRoutine, routesOf, slotOf } from "../engine/run";
import { nameKey, namesIn } from "../engine/values";
import { plainWords, say, wordParts } from "./editorWords";
import { readTyped } from "../goals/vocabulary";
import { chipLabel } from "../goals/phrases";
import { declareAll } from "./declare";
import { namesOffered, planView } from "../engine/runView";
import { draftData, draftOf } from "../engine/draft";
import { placesShown } from "../engine/places";
import { draftChanged, draftChanges, savedGap, shownGap, shownItemMeta, versionOf } from "./routineMeta";

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);
const fold = (s) => (typeof s === "string" ? s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "") : "");

/**
 * The named routines, by name (the library): each with its gap line, step count, whether it is being edited, and its
 * open run. `query`: only those whose name, gap line or step words hold it (case and accents aside).
 */
export function routineList(data, query = "") {
  const open = new Map(openRuns(data).map((r) => [r.routineId, r.id]));
  const q = fold(query).trim();
  return Object.keys(data.routines)
    .map((id) => readRoutine(data, id))
    // (A goal's own copy of its method is kept with the goal, not listed here: Revision 71.)
    .filter((r) => r && r.named && !r.removedAt && !r.task && !r.ownedBy)
    .filter((r) => !q || [r.words, savedGap(data, r.id), ...r.items.map((i) => i.text ?? i.wait ?? "")].some((t) => fold(t).includes(q)))
    .sort((a, b) => a.words.localeCompare(b.words) || (a.id < b.id ? -1 : 1))
    .map((r) => {
      const d = draftOf(data, r.id);
      return {
        id: r.id,
        words: r.words,
        gap: savedGap(data, r.id),
        steps: r.items.length,
        draft: !!d,
        changed: draftChanged(data, r.id),
        runId: open.get(r.id) ?? null,
      };
    });
}

/** Revision 92: a row's note in plain words — what it gives is said on its own line, a For each over a value given above is said by its own words, and no braces are shown. */
const plainNote = (r, meta) => (r.each && !r.each.kept && !r.each.own ? "" : noteOf({ ...r, gives: undefined }, meta)).replace(/\{([^{}]+)\}/g, (_, n) => `“${say(n)}”`);

/** The row's words as the editor says what it is, when it is more than a step. */
function noteOf(r, meta) {
  if (r.each) return r.each.kept ? "a list kept in the routine" : r.each.own ? "its own list, asked when it runs" : `over {${r.each.list}}, given above`;
  if (r.any) return "parts done in any order";
  if (r.kind === "routine" && !r.broken) {
    if (r.call?.removed) return "a routine (removed)";
    const withs = (r.call?.inputs ?? []).map((i) => (i.mode === "name" ? (i.name.toLowerCase() === i.input.toLowerCase() ? `with {${i.input}}` : `with {${i.name}} as ${i.input}`) : i.mode === "typed" ? `with “${i.typed}” as ${i.input}` : `asks {${i.input}}`));
    return ["runs a routine", ...withs].join(" · ");
  }
  if (r.kind === "wait") return "a wait";
  const bits = [];
  if (r.gives) bits.push(`gives {${r.gives}}`);
  if (meta?.options?.length) bits.push(`choose: ${meta.options.join(" / ")}`);
  if (meta?.produces === "action") bits.push("an action");
  if (r.asks?.length) bits.push(`asks ${r.asks.map((n) => `{${n}}`).join(", ")}`);
  return bits.join(" · ");
}

const uniq = (names) => {
  const out = [];
  for (const n of names) if (n && !out.some((o) => nameKey(o) === nameKey(n))) out.push(n);
  return out;
};
const braces = (names) => names.map((n) => `{${n}}`).join(", ");

/** A value as a chip: its name, its words, its type (when it is one), and what is wrong with it, if anything. */
function chip(name, flag = "") {
  const t = readTyped(name);
  return { name, label: chipLabel(name), ...(t.known && { type: t.type }), ...(flag && { flag }) };
}

/** Goals slice 3: a signature in words — "Takes {aim} · gives {piece}". */
function signatureWords(takes, gives) {
  if (!takes.length && !gives.length) return "Takes and gives nothing";
  const parts = [];
  if (takes.length) parts.push(`Takes ${braces(takes)}`);
  if (gives.length) parts.push(`${parts.length ? "gives" : "Gives"} ${braces(gives)}`);
  return parts.join(" · ");
}

/** What a routine's own row gives (a step its name; a call what its routine gives) and reads (its words' names, a call's inputs, a For each's list, an open place's value). */
function rowIO(view, item, r) {
  if (!item) return { gives: [], reads: [] };
  if (isRef(item)) {
    const t = readRoutine(view, item.ref);
    if (t?.named && !t.removedAt) {
      const io = callIO(view, item.ref);
      const withs = Array.isArray(item.with) ? item.with : [];
      const reads = io.asks.flatMap((input) => {
        const b = withs.find((w) => w && nameKey(w.input) === nameKey(input));
        return !b ? [input] : b.name ? [b.name] : [];
      });
      return { gives: io.gives, reads };
    }
    return { gives: [], reads: r?.each ? [r.each.list] : [] };
  }
  const o = outOf(item);
  const reads = namesIn(item.text ?? item.wait ?? "").map((x) => x.name);
  // Revision 79: a row that runs the routine a decision chose reads what any of those routines takes, and gives what
  // every one of them gives (the output they share).
  const slot = slotOf(item);
  const routes = slot && r?.seq ? routesOf((readRoutine(view, r.seq)?.items ?? []).find((i) => routesOf(i) && nameKey(outOf(i) ?? "") === nameKey(slot)))?.routes : undefined;
  if (routes?.length) {
    const ios = routes.map((id) => callIO(view, id));
    return { gives: ios[0].gives.filter((g) => ios.every((io) => io.gives.some((x) => nameKey(x) === nameKey(g)))), reads: uniq([...reads, ...ios.flatMap((io) => io.asks)]) };
  }
  return { gives: o ? [o] : [], reads };
}

/**
 * The routine editor: the routine as its draft reads (Edit) or as saved, row by row (`planView`), and which rows can be
 * edited in it — the routine's own rows and those of its own smaller sequences (a step broken down, a For each, an In
 * any order block). A routine it calls is its call's row only: its own rows are edited in it.
 */
export function routineEditor(data, routineId) {
  const saved = readRoutine(data, routineId);
  if (!saved || saved.removedAt || !saved.named) return null;
  const d = draftOf(data, routineId);
  // Revision 63: a routine always states what it takes and gives; one stored before that is read from its steps.
  const view = declareAll(d ? draftData(data, routineId) : data);
  const pv = planView(view, { routineId });
  if (!pv) return null;
  const mine = (seq) => seq === routineId || readRoutine(view, seq)?.named === false;
  const raw = (seq, itemId) => (own(view.routines, seq)?.items ?? []).find((i) => i && i.id === itemId);
  // Rows of another routine it calls are that routine's: shown by the call's row only, edited in that routine.
  const calls = new Set(pv.rows.filter((r) => r.kind === "routine" && r.ref && readRoutine(view, r.ref)?.named).map((r) => r.path.join("/")));
  const insideCall = (r) => r.path.some((_, i) => i < r.path.length - 1 && calls.has(r.path.slice(0, i + 1).join("/")));
  const own_ = pv.rows.filter((r) => !insideCall(r));
  // Goals slice 3: what it takes and gives — declared, or read from its steps — and what it gives that nothing reads.
  const saidSig = readRoutine(view, routineId)?.sig;
  const io = callIO(view, routineId);
  const undeclared = saidSig ? callIO({ ...view, routines: { ...view.routines, [routineId]: { ...own(view.routines, routineId), sig: undefined } } }, routineId) : io;
  const ios = own_.map((r) => rowIO(view, raw(r.seq, r.itemId), r));
  const given = uniq(ios.flatMap((x) => x.gives));
  const read = new Set(ios.flatMap((x) => x.reads).map(nameKey));
  const unread = saidSig ? given.filter((n) => !read.has(nameKey(n)) && !saidSig.gives.some((g) => nameKey(g) === nameKey(n))) : [];
  const unreadKeys = new Set(unread.map(nameKey));
  // A step reading a value the routine neither takes nor gets from a step before it (in run order; a For each's item is
  // its own inside it).
  const known = new Set((saidSig?.takes ?? io.asks).map(nameKey));
  const needsOf = own_.map((r, i) => {
    if (r.each) known.add(nameKey(r.each.item));
    const needs = ios[i].reads.filter((n) => !known.has(nameKey(n)));
    for (const g of ios[i].gives) known.add(nameKey(g));
    return needs;
  });
  const rows = own_.map((r, rowAt) => {
    const seq = readRoutine(view, r.seq);
    const item = raw(r.seq, r.itemId);
    const block = r.each && r.ref ? readRoutine(view, r.ref) : null;
    const carry = block?.each?.carry ?? [];
    const carryOffers = block ? uniq(block.items.flatMap((i) => rowIO(view, i).gives)).filter((n) => nameKey(n) !== nameKey(block.each.item) && nameKey(n) !== nameKey(block.each.list)) : [];
    const needs = needsOf[rowAt];
    // (What it asks is said once: by the flag, when it is one the routine neither takes nor gives before it.)
    const asks = (r.asks ?? []).filter((a) => !needs.some((n) => nameKey(n) === nameKey(a)));
    const notes = [noteOf({ ...r, asks }, r.kind === "step" && !r.ref ? shownItemMeta(data, routineId, item) : null)];
    if (r.gives && unreadKeys.has(nameKey(r.gives))) notes.push("given, never read");
    if (carry.length) notes.push(`carries ${braces(carry)}`);
    if (needs.length) notes.push(`needs ${needs.map((n) => `“${n}”`).join(", ")}: nothing before it gives ${needs.length === 1 ? "it" : "them"}, and the routine doesn’t take ${needs.length === 1 ? "it" : "them"}`);
    const meta = r.kind === "step" && !r.ref ? shownItemMeta(data, routineId, item) : null;
    const index = seq ? seq.items.findIndex((i) => i.id === r.itemId) : -1;
    const ref = r.ref ? readRoutine(view, r.ref) : null;
    return {
      ...r,
      key: r.path.join("/"),
      editable: !!d && mine(r.seq),
      inBlock: !!(seq?.each || seq?.any),
      inAny: !!seq?.any,
      index,
      // A block of its own (a step broken down, a For each, an In any order block): steps can be added inside it.
      opens: !!r.ref && ref?.named === false,
      meta,
      // Only a plain step gives a value; a step with a value can offer choices.
      canGive: r.kind === "step" && !r.ref && !r.slot,
      note: notes.filter(Boolean).join(" · "),
      // Revision 92: the row in the editor's one vocabulary — its words in parts (a value by its plain words; one
      // nothing gives is marked), what it gives, the rest of its note, and whether what it gives is used by nothing.
      // (A For each's words carry its item bare, "For each source · this in {source}": braced here, it is said as a value.)
      parts: wordParts(r.each ? `For each {${r.each.item}} in {${r.each.list}}` : r.words, needs),
      label: plainWords(r.each ? `For each {${r.each.item}} in {${r.each.list}}` : r.words),
      givesLabel: r.gives ? say(r.gives) : "",
      says: [plainNote({ ...r, asks }, meta), carry.length ? `carries ${carry.map((n) => `“${say(n)}”`).join(", ")}` : ""].filter(Boolean).join(" · "),
      unread: !!r.gives && unreadKeys.has(nameKey(r.gives)),
      ...(r.gives && { typed: readTyped(r.gives) }),
      ...(block && { carry, carryOffers }),
      ...(needs.length && { needs }),
    };
  });
  const routineRec = own(view.routines, routineId);
  return {
    routineId,
    name: pv.name,
    gap: d ? shownGap(data, routineId) : savedGap(data, routineId),
    version: versionOf(data, routineId),
    editing: !!d,
    changed: draftChanged(data, routineId),
    changes: draftChanges(data, routineId),
    rows,
    divider: pv.divider ?? null,
    places: placesShown(routineRec?.places),
    runId: pv.runId ?? null,
    // The names given in it: what a For each can go over, and what a call's input can be given.
    names: namesOffered(pv.rows, { mode: "end" }),
    // Other named routines it could call (not itself; the engine refuses a routine that would call itself).
    callable: routineList(data).filter((r) => r.id !== routineId),
    fromWorkflow: typeof own(data.routines, routineId)?.workflow?.id === "string",
    signature: { declared: !!saidSig, takes: io.asks, gives: io.gives, words: signatureWords(io.asks, io.gives) },
    // Revision 63: the Takes and Gives rows, as plain chips; a declared give no step gives is flagged.
    takes: io.asks.map((name) => chip(name)),
    gives: io.gives.map((name) => chip(name, given.some((g) => nameKey(g) === nameKey(name)) ? "" : "No step gives it")),
    signatureOffers: { takes: uniq([...(saidSig?.takes ?? []), ...undeclared.asks, ...given]), gives: uniq([...(saidSig?.gives ?? []), ...given]) },
    unread,
    // Revision 92: every value the routine has (what it takes, what its steps give), for reading plain words back to
    // a name; and the ones a new step can use, as chips.
    known: uniq([...io.asks, ...given]),
    uses: uniq([...io.asks, ...namesOffered(pv.rows, { mode: "end" })]).map((name) => chip(name)),
    needed: uniq(needsOf.flat()),
  };
}
