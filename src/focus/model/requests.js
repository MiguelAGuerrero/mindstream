// ---------------------------------------------------------------------------
// Requests Focus accepted, and the runs that answer them (slice 3). Pure.
//
// A run made for a request keeps the request's id on itself (`focus.handoffId`),
// and the request names the run (`to.ref`). A context Focus accepted a request
// into before slice 3 was brought in as a run that kept the same id; its
// request still names the old context, which the import's map turns into the
// run.
// ---------------------------------------------------------------------------
import { readRecord } from "../../engine/record";

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

/** The run that answers request `h` (accepted by Focus), or null when there is none. */
export function runForRequest(data, h, contexts = {}) {
  if (!h?.id) return null;
  const ref = h.to?.ref;
  if (ref && own(data.runs, ref)?.focus?.handoffId === h.id) return ref;
  for (const run of Object.values(data.runs)) if (run?.focus?.handoffId === h.id) return run.id;
  const mapped = ref ? own(contexts, ref) : undefined;
  return mapped && own(data.runs, mapped) ? mapped : null;
}

/**
 * The reply a finished run gives the request it answers: resolved, with what it gave — the values it logged (one line
 * each, "name: words"; the last one given is the reply's text) and its notes — and the minutes Focus counted before the
 * runbook (a context brought in), if any.
 */
export function requestOutcome(data, runId) {
  const raw = own(data.runs, runId);
  const record = readRecord(raw);
  const values = (record?.values ?? raw?.values ?? []).filter((v) => v && typeof v.name === "string" && Array.isArray(v.items));
  const lines = values.map((v) => `${v.name}: ${v.items.join(", ")}`);
  const notes = (record?.notes ?? []).map((n) => n.text).filter(Boolean);
  const last = values.at(-1);
  const text = last ? last.items.join(", ") : notes.at(-1) ?? "";
  const seconds = raw?.focus?.spentSeconds;
  return {
    outcome: "resolved",
    ...(text && { text }),
    notes: [...lines, ...notes].slice(0, 10),
    ...(typeof seconds === "number" && seconds > 0 && { minutes: Math.round(seconds / 60) }),
  };
}
