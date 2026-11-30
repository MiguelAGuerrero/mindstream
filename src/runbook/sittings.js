// ---------------------------------------------------------------------------
// Quiet time (slice 5 of the runbook merge; survey §4, Miguel 2026-11-30:
// "record quietly, off by default"). A sitting is one stretch of attention on
// a run: opened when the run is taken up, closed when it is put down.
//
//   run.sittings = [{ from: ISO, to?: ISO, at: itemId, cut?: true }]
//
// A field on the run's body that the engine keeps and does not read (README
// rule 3), written by the runbook store, never by `run.ts`. Pure functions of
// the engine's data; they read no clock (the caller passes `now`).
//
// The rule, applied after every write while time is on: the run that is
// running has exactly one open sitting, and no other run has one. Time off: no
// run has one (turning it off closes any that is open). Nothing here counts
// down, alarms or keeps a streak; nothing is shown while working.
//
// A sitting left open (the tab closed, the phone locked) is closed when the
// data is next read, at the run's last-touched time, and marked `cut`: never
// at "now", which would count the time away as time spent.
// ---------------------------------------------------------------------------
import { currentRun, isRunning, place, readRun } from "../engine/run";

/** A sitting left open longer than this past the run's last touch is closed when the data is read. */
export const STALE_MS = 30 * 60 * 1000;

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);
const iso = (v) => typeof v === "string" && Number.isFinite(Date.parse(v));

/** A run's sittings as stored, the well-formed ones only. */
export function sittingsOf(raw) {
  return (Array.isArray(raw?.sittings) ? raw.sittings : []).filter((s) => s && iso(s.from) && (s.to === undefined || iso(s.to)));
}

const isOpen = (raw) => {
  const list = Array.isArray(raw?.sittings) ? raw.sittings : [];
  const last = list[list.length - 1];
  return !!last && typeof last === "object" && last.to === undefined;
};

/** The run that is running (taken up), or null. */
function runningId(data) {
  const cur = currentRun(data);
  return cur && !cur.endedAt && isRunning(data, cur) ? cur.id : null;
}

/** The raw run with its open sitting closed at `to` (never before it began). */
function closed(raw, to, cut = false) {
  const list = raw.sittings.slice();
  const last = list[list.length - 1];
  const end = Date.parse(to) < Date.parse(last.from) ? last.from : to;
  list[list.length - 1] = { ...last, to: end, ...(cut && { cut: true }) };
  return { ...raw, sittings: list };
}

/** The raw run with a sitting opened now, on the item it is on. */
function opened(data, raw, now) {
  const run = readRun(data, raw.id);
  const at = run ? place(data, run)?.item?.id : undefined;
  const list = Array.isArray(raw.sittings) ? raw.sittings : [];
  return { ...raw, sittings: [...list, { from: now, ...(typeof at === "string" && { at }) }] };
}

function withRuns(data, changed) {
  return Object.keys(changed).length ? { ...data, runs: { ...data.runs, ...changed } } : data;
}

/**
 * The data after a write, with its sittings kept to the rule: the run that is running has one open sitting (opened now
 * if it has none, when `on`), and every other run's open sitting is closed now. Same data when nothing changes.
 */
export function withSittings(data, now, on) {
  const running = on ? runningId(data) : null;
  const changed = {};
  for (const [id, raw] of Object.entries(data.runs ?? {})) {
    if (id !== running && raw && isOpen(raw)) changed[id] = closed(raw, now);
  }
  const raw = running ? own(data.runs, running) : undefined;
  if (raw && !isOpen(raw)) changed[running] = opened(data, raw, now);
  return withRuns(data, changed);
}

/**
 * On reading the data: every open sitting that was left behind is closed at its run's last touch, marked `cut` — one on
 * a run that is not running, or whose last touch is more than STALE_MS before `now`. A sitting on the running run touched
 * a moment ago stays open (a reload in the middle of work). Same data when nothing changes.
 */
export function closeLeftOpen(data, now, gap = STALE_MS) {
  const running = runningId(data);
  const changed = {};
  for (const [id, raw] of Object.entries(data.runs ?? {})) {
    if (!raw || !isOpen(raw)) continue;
    const touched = iso(raw.touchedAt) ? raw.touchedAt : raw.sittings[raw.sittings.length - 1].from;
    const stale = Date.parse(now) - Date.parse(touched) > gap;
    if (id !== running || stale || raw.endedAt) changed[id] = closed(raw, Date.parse(touched) < Date.parse(now) ? touched : now, true);
  }
  return withRuns(data, changed);
}

/** Whole minutes a run was sat with: its closed sittings, and an open one up to `now` when given. Rounded. */
export function minutesOf(raw, now = null) {
  let ms = 0;
  for (const s of sittingsOf(raw)) {
    const to = s.to ?? now;
    if (!to) continue;
    ms += Math.max(0, Date.parse(to) - Date.parse(s.from));
  }
  return Math.round(ms / 60000);
}

/** "about 40 min over 3 sittings" — time in words, for a record or a reply's note; "" when none was kept. */
export function sittingsWords(raw) {
  const list = sittingsOf(raw).filter((s) => s.to);
  if (!list.length) return "";
  const min = minutesOf(raw);
  const time = min < 1 ? "under a minute" : `about ${min} min`;
  return list.length === 1 ? `${time}, one sitting` : `${time} over ${list.length} sittings`;
}
