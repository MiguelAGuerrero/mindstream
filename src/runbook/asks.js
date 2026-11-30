// ---------------------------------------------------------------------------
// A run step asking another tool, and what comes back (slice 5 of the runbook
// merge). Kept on the run's `focus` field, which the engine keeps and does not
// read (README rule 3). Pure transforms of a raw run record.
//
//   focus.asks  = [{ id, item, seq?, want, to, at }]
//       the requests the run's steps sent and still wait on: `id` is the
//       request's, `item` the step that asked (several per step, and per run).
//   focus.given = [{ id, item, step, from, outcome, text?, artifact?, handoff?, at }]
//       what a step was given: a reply's words and artifact (`from` the tool
//       that answered, `outcome` "resolved" or "question"), or a link or words
//       the person gave it themselves (`from: "you"`). The step's value from
//       another tool, shown on the card and in the values row.
//
// Before slice 5 a run waited on one request for steps, `focus.awaiting` (an
// id). It is read as one ask (`legacy: true`), and cleared when that ask ends.
// ---------------------------------------------------------------------------
import { cleanArtifact } from "../handoff/handoffModel.js";

const MAX_ASKS = 12;
const MAX_GIVEN = 50;

const focusOf = (raw) => (raw?.focus && typeof raw.focus === "object" ? raw.focus : {});
const str = (v) => (typeof v === "string" && v ? v : null);

/** The requests a run waits on, oldest first (an old single `awaiting` included, its step unknown here). */
export function asksOf(raw) {
  const f = focusOf(raw);
  const asks = (Array.isArray(f.asks) ? f.asks : []).filter((a) => a && str(a.id));
  const legacy = str(f.awaiting);
  return legacy && !asks.some((a) => a.id === legacy) ? [{ id: legacy, item: null, want: null, legacy: true }, ...asks] : asks;
}

function withFocus(raw, fields) {
  const focus = { ...focusOf(raw), ...fields };
  for (const k of Object.keys(focus)) if (focus[k] === undefined || focus[k] === null) delete focus[k];
  return { ...raw, focus };
}

/** The run waiting on one more request, sent by its step `item`. Same record when it waits on it already. */
export function withAsk(raw, { id, item, seq, want, to, at } = {}) {
  if (!str(id) || !str(item) || asksOf(raw).some((a) => a.id === id)) return raw;
  const own = (Array.isArray(focusOf(raw).asks) ? focusOf(raw).asks : []).filter((a) => a && str(a.id));
  const ask = { id, item, ...(str(seq) && { seq }), ...(str(want) && { want }), ...(str(to) && { to }), ...(str(at) && { at }) };
  return withFocus(raw, { asks: [...own, ask].slice(-MAX_ASKS) });
}

/** The run no longer waiting on request `id` (answered, turned down, or stopped). Same record when it was not. */
export function withoutAsk(raw, id) {
  const f = focusOf(raw);
  const own = Array.isArray(f.asks) ? f.asks : [];
  const legacy = f.awaiting === id;
  if (!legacy && !own.some((a) => a?.id === id)) return raw;
  const rest = own.filter((a) => a?.id !== id);
  return withFocus(raw, { asks: rest.length ? rest : undefined, ...(legacy && { awaiting: undefined }) });
}

/** What the run's steps were given, oldest first. */
export function givenOf(raw) {
  const f = focusOf(raw);
  return (Array.isArray(f.given) ? f.given : []).filter((g) => g && str(g.id) && str(g.item));
}

/**
 * The run with something given to its step `item`: words and/or a link (`artifact`), a reply's one line (`text`), from a
 * tool or the person (`from: "you"`). Same record when it holds nothing, or when that reply was taken already.
 */
export function withGiven(raw, { id, item, step = "", from, outcome = "resolved", text, artifact, handoff, at } = {}) {
  const art = cleanArtifact(artifact);
  const line = typeof text === "string" ? text.trim() : "";
  if (!str(id) || !str(item) || (!art && !line)) return raw;
  if (handoff && givenOf(raw).some((g) => g.handoff === handoff)) return raw;
  const entry = {
    id,
    item,
    step: typeof step === "string" ? step : "",
    from: str(from) ?? "you",
    outcome: outcome === "question" ? "question" : "resolved",
    ...(line && { text: line }),
    ...(art && { artifact: art }),
    ...(str(handoff) && { handoff }),
    ...(str(at) && { at }),
  };
  return withFocus(raw, { given: [...givenOf(raw), entry].slice(-MAX_GIVEN) });
}

/** The run without given entry `id`. Same record when it has none. */
export function withoutGiven(raw, id) {
  const list = givenOf(raw);
  if (!list.some((g) => g.id === id)) return raw;
  const rest = list.filter((g) => g.id !== id);
  return withFocus(raw, { given: rest.length ? rest : undefined });
}

/** The ask for request `id` marked taken (its reply's steps are waiting to be taken up or put aside). Same record when it is. */
export function withAskTaken(raw, id, at) {
  const f = focusOf(raw);
  const own = Array.isArray(f.asks) ? f.asks : [];
  const i = own.findIndex((a) => a?.id === id);
  if (i < 0) {
    // An old single `awaiting`: made an ask of its own, taken.
    if (f.awaiting !== id) return raw;
    return withFocus(raw, { awaiting: undefined, asks: [...own, { id, item: null, taken: at }] });
  }
  if (own[i].taken) return raw;
  const asks = own.slice();
  asks[i] = { ...own[i], taken: at };
  return withFocus(raw, { asks });
}
