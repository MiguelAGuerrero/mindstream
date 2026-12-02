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
import { givenOf } from "../../runbook/asks";
import { minutesOf, sittingsWords } from "../../runbook/sittings";
import { writeText, writeView } from "../../runbook/writeEach";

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
 * each, "name: words"; the last one given is the reply's text), its notes, and what its steps were given (the last
 * words or link given is the reply's artifact) — and its minutes: the sittings kept while time was recorded (slice 5),
 * else the minutes Focus counted before the runbook (a context brought in). A run with no time kept says nothing of
 * time (no "0 min").
 */
export function requestOutcome(data, runId) {
  const raw = own(data.runs, runId);
  // Write with a routine (Revision 65): everything written, as written, is what goes back; `write` only writes.
  const written = writeView(data, runId);
  if (written) {
    const words = writeText(written);
    const time = sittingsWords(raw);
    return {
      outcome: "resolved",
      text: `${written.written} of ${written.of} written`,
      notes: time ? [`Time: ${time}`] : [],
      ...(words && { artifact: { words } }),
    };
  }
  const record = readRecord(raw);
  const values = (record?.values ?? raw?.values ?? []).filter((v) => v && typeof v.name === "string" && Array.isArray(v.items));
  const lines = values.map((v) => `${v.name}: ${v.items.join(", ")}`);
  const notes = (record?.notes ?? []).map((n) => n.text).filter(Boolean);
  const given = givenOf(raw).filter((g) => g.outcome === "resolved");
  const lastGiven = given.at(-1);
  // Each step's given, one line each — but the last, which travels whole as the reply's artifact.
  const givenLines = given.slice(0, -1).map((g) => `${(g.step || "A step").replace(/[.:]+$/, "")}: ${g.artifact?.link?.name ?? g.text ?? g.artifact?.words?.split("\n")[0] ?? ""}`);
  const last = values.at(-1);
  const text = last ? last.items.join(", ") : notes.at(-1) ?? lastGiven?.text ?? "";
  const kept = minutesOf(raw);
  const seconds = raw?.focus?.spentSeconds;
  const minutes = kept > 0 ? kept : typeof seconds === "number" && seconds > 0 ? Math.round(seconds / 60) : 0;
  const time = sittingsWords(raw);
  return {
    outcome: "resolved",
    ...(text && { text }),
    notes: [...lines, ...givenLines, ...notes, ...(time ? [`Time: ${time}`] : [])].slice(0, 10),
    ...(minutes > 0 && { minutes }),
    ...(lastGiven?.artifact && { artifact: lastGiven.artifact }),
  };
}
