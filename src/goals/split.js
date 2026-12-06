// ---------------------------------------------------------------------------
// Goals: a split's parts (decision 11 of docs/general-routine-proposal.md). The step "Find out what each of {list}
// comes to, each worked out as a goal of its own" is where the general routine maps itself over smaller aims: each
// item of the list is a goal of its own, part of that step, and what each comes to fills the step's list; the step after
// it puts them together. Pure.
// ---------------------------------------------------------------------------
import { place, readRun, visibleValue } from "../engine/run";
import { nameKey, namesIn } from "../engine/values";
import { goalStep } from "./goalView";

const GATHERS = nameKey("finding · sub");
const OPENS = /^Find out what each of \{([^}]+)\} comes to, each worked out as a goal of its own/;
// Revision 91: the same routine run on what came of it, to make it meet what still falls short. One goal, or none.
const IMPROVED = nameKey("claim · revised");
const IMPROVES = /^Make \{([^}]+)\} meet \{([^}]+)\}, worked out again from the start as a goal of its own/;

const itemsOf = (data, run, name) => (visibleValue(data, run, nameKey(name))?.items ?? []).map((x) => String(x).trim()).filter(Boolean);

/**
 * The split step the run stands on: `{ key, parts }` (the step's place and the smaller aims to work), else null. An
 * empty list gives no parts: the step is worked over nothing and goes on with nothing, as a call over none does.
 * The improvement step is one too: its one part is the result to make meet what falls short, or none when nothing does.
 */
export function splitAt(data, runId) {
  const v = goalStep(data, runId);
  const run = readRun(data, runId);
  if (!v || !run || v.ended || v.canBegin || !v.field) return null;
  const item = place(data, run)?.item;
  const text = String(item?.text ?? "");
  const field = nameKey(v.field.name);
  const names = namesIn(text).map((n) => n.key);
  if (field === GATHERS) {
    const list = OPENS.exec(text)?.[1];
    if (!list || !names.includes(nameKey(list))) return null;
    return { key: v.key, parts: [...new Set(itemsOf(data, run, list))] };
  }
  if (field === IMPROVED) {
    const m = IMPROVES.exec(text);
    if (!m || !names.includes(nameKey(m[1])) || !names.includes(nameKey(m[2]))) return null;
    const short = itemsOf(data, run, m[2]);
    const what = itemsOf(data, run, m[1]).join(" ");
    return { key: v.key, parts: short.length ? [`Make “${what || "it"}” meet: ${short.join("; ")}`] : [] };
  }
  return null;
}
