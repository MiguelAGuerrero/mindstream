// ---------------------------------------------------------------------------
// Every routine says what it takes and gives (roadmap Revision 63, Miguel:
// "always declared"). The engine's signature is opt-in (Goals slice 1); here a
// named routine that has none yet is given what its steps read now, once — so
// it behaves exactly as before, and from then on what it states is what it
// takes and gives. Pure.
// ---------------------------------------------------------------------------
import { callIO, readRoutine } from "../engine/run";

/** `data` with each named, live routine that has no signature given its read one; the same object when there is none. */
export function declareAll(data) {
  let routines = null;
  for (const id of Object.keys(data?.routines ?? {})) {
    const raw = data.routines[id];
    const s = readRoutine(data, id);
    // (A stored signature this version cannot read is left as it is, never written over.)
    if (!s?.named || s.removedAt || s.task || raw.sig !== undefined) continue;
    const io = callIO(data, id);
    routines ??= { ...data.routines };
    routines[id] = { ...raw, sig: { takes: [...io.asks], gives: [...io.gives] } };
  }
  return routines ? { ...data, routines } : data;
}
