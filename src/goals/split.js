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

/**
 * The split step the run stands on: `{ key, parts }` (the step's place and the smaller aims to work), else null. An
 * empty list gives no parts: the step is worked over nothing and goes on with nothing, as a call over none does.
 */
export function splitAt(data, runId) {
  const v = goalStep(data, runId);
  const run = readRun(data, runId);
  if (!v || !run || v.ended || v.canBegin || nameKey(v.field?.name ?? "") !== GATHERS) return null;
  const item = place(data, run)?.item;
  const list = OPENS.exec(String(item?.text ?? ""))?.[1];
  if (!list || !namesIn(item.text).some((n) => n.key === nameKey(list))) return null;
  const parts = (visibleValue(data, run, nameKey(list))?.items ?? []).map((x) => String(x).trim()).filter(Boolean);
  return { key: v.key, parts: [...new Set(parts)] };
}
