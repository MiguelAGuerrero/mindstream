// Bring in adds beside what is here (slice 6, Revision 48), checked against the runbook app's golden backups.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fromBackup } from "../engine/backup";
import { emptyData } from "../engine/types";
import { emptyWire } from "./wire";
import { backupHolds, freshness, isNewer, mergeLines, planMerge, wireOfBackup } from "./importMerge";

const golden = (name) => fromBackup(readFileSync(new URL(`./fixtures/golden/${name}`, import.meta.url), "utf8"));
const listedNames = (data) => Object.values(data.routines).filter((r) => r.named && !r.removedAt).map((r) => r.words).sort();
const COLLECTIONS = ["threads", "activities", "routines", "runs"];
const BACKUPS = ["backup-format1.json", "backup-format2.json", "p90-backup.json", "p115-backup.json", "b20-backup.json"];

describe("planMerge", () => {
  it.each(BACKUPS)("%s into an empty profile: exactly the backup, everything counted as added", (name) => {
    const incoming = golden(name);
    const plan = planMerge(emptyData(), incoming);
    expect(plan.nothing).toBe(Object.values(incoming).every((v) => typeof v !== "object" || !Object.keys(v).length));
    expect(plan.data).toEqual({ ...incoming, version: 2 });
    expect(plan.renamed).toEqual([]);
    expect(plan.counts.runs.add).toBe(Object.keys(incoming.runs).length);
    expect(plan.counts.earlier.add).toBe(Object.keys(incoming.threads).length + Object.keys(incoming.activities).length);
  });

  it.each(BACKUPS)("%s twice: the second time adds nothing", (name) => {
    const incoming = golden(name);
    const once = planMerge(emptyData(), incoming);
    const twice = planMerge(once.data, incoming);
    expect(twice.nothing).toBe(true);
    expect(twice.data).toBe(once.data);
    expect(mergeLines(twice).adds).toBe("Nothing to bring in: everything in it is already here.");
  });

  it("p90 beside p115: every record of both is kept, and the names p90 already has get (2)", () => {
    const p115 = golden("p115-backup.json");
    const p90 = golden("p90-backup.json");
    const plan = planMerge(p115, p90);
    for (const c of COLLECTIONS) {
      expect(Object.keys(plan.data[c]).sort()).toEqual([...new Set([...Object.keys(p115[c]), ...Object.keys(p90[c])])].sort());
      for (const [id, r] of Object.entries(p115[c])) expect(plan.data[c][id]).toBe(r); // nothing here changed, same objects
    }
    expect(plan.renamed).toEqual(
      expect.arrayContaining([
        { from: "Tidy the desk", to: "Tidy the desk (2)" },
        { from: "Learn Spanish", to: "Learn Spanish (2)" },
      ]),
    );
    expect(plan.renamed).toHaveLength(2);
    // No two listed routines share a name.
    const names = listedNames(plan.data).map((n) => n.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    // A renamed routine brought in again matches: nothing more is added.
    expect(planMerge(plan.data, p90).nothing).toBe(true);
    const lines = mergeLines(plan);
    expect(lines.adds).toBe(`Adds 3 routines and ${Object.keys(p90.runs).length} runs.`);
    expect(lines.keeps).toMatch(/Nothing here is removed/);
  });

  it("p115 beside b20 (the same records, some changed): each id kept as the newer copy, whichever side has it", () => {
    const b20 = golden("b20-backup.json");
    const p115 = golden("p115-backup.json");
    const one = planMerge(p115, b20);
    const other = planMerge(b20, p115);
    let fromB20 = 0;
    for (const c of COLLECTIONS) {
      for (const id of Object.keys(b20[c])) {
        if (!(id in p115[c])) continue;
        const want = isNewer(p115[c][id], b20[c][id]) ? p115[c][id] : b20[c][id];
        if (want === b20[c][id] && JSON.stringify(b20[c][id]) !== JSON.stringify(p115[c][id])) fromB20++;
        // Newer wins both ways round (a run brought in may lose its status: one run at a time).
        const bare = ({ status: _s, ...r }) => r;
        if (isNewer(b20[c][id], p115[c][id])) expect(bare(one.data[c][id])).toEqual(bare(b20[c][id]));
        else expect(one.data[c][id]).toBe(p115[c][id]);
        if (isNewer(p115[c][id], b20[c][id])) expect(bare(other.data[c][id])).toEqual(bare(p115[c][id]));
        else expect(other.data[c][id]).toBe(b20[c][id]);
      }
    }
    expect(fromB20).toBeGreaterThan(0);
    expect(one.counts.runs.newer + one.counts.runs.same + one.counts.runs.kept).toBe(Object.keys(p115.runs).filter((id) => id in b20.runs).length);
    expect(one.renamed).toEqual([]);
  });

  it("a run here that the app is on stays the one: runs brought in are put down", () => {
    const p90 = golden("p90-backup.json");
    const p115 = golden("p115-backup.json");
    const onHere = Object.values(p115.runs).find((r) => r.status);
    expect(onHere).toBeTruthy();
    expect(Object.values(p90.runs).some((r) => r.status)).toBe(true);
    const plan = planMerge(p115, p90);
    const withStatus = Object.values(plan.data.runs).filter((r) => r.status);
    expect(withStatus.map((r) => r.id)).toEqual([onHere.id]);
    // And with nothing on here, the backup's run keeps its status.
    expect(Object.values(planMerge(emptyData(), p90).data.runs).filter((r) => r.status)).toHaveLength(1);
  });

  it("never changes or removes the requests and shelf here; adds a Mindstream backup's own that are not here", () => {
    const hereWire = { handoffs: { h1: { id: "h1", text: "mine" } }, shelf: { s1: { id: "s1", text: "mine" } } };
    const incomingWire = wireOfBackup({ mindstream: { version: 1, handoffs: { h1: { id: "h1", text: "theirs" }, h2: { id: "h2", text: "new" } }, shelf: { s2: { id: "s2", text: "new" } } } });
    const plan = planMerge(emptyData(), golden("p90-backup.json"), { here: hereWire, incoming: incomingWire });
    expect(plan.wire.handoffs.h1).toBe(hereWire.handoffs.h1);
    expect(plan.wire.shelf.s1).toBe(hereWire.shelf.s1);
    expect(plan.wire.handoffs.h2.text).toBe("new");
    expect(plan.wire.shelf.s2.text).toBe("new");
    expect(plan.counts.handoffs).toMatchObject({ add: 1, same: 1 });
    // A runbook-app backup carries none: the wire here is the same object.
    expect(planMerge(emptyData(), golden("p90-backup.json"), { here: hereWire, incoming: wireOfBackup({}) }).wire).toBe(hereWire);
  });

  it("an unused starter here gives way to the backup's of the same name; a used one is kept and the backup's renamed", () => {
    const starter = (id, words, extra = {}) => ({ id, words, named: true, createdAt: "2026-11-01T00:00:00.000Z", items: [], starter: true, ...extra });
    const here = { ...emptyData(), routines: { "seed-decide-0001": starter("seed-decide-0001", "Decide"), "seed-plan-0002": starter("seed-plan-0002", "Plan a project") } };
    here.runs = { r1: { id: "r1", routineId: "seed-plan-0002", startedAt: "2026-11-02T00:00:00.000Z", frames: [] } };
    const incoming = { ...emptyData(), routines: { "back-decide-0003": starter("back-decide-0003", "Decide"), "back-plan-0004": starter("back-plan-0004", "Plan a project") } };
    const plan = planMerge(here, incoming);
    expect(plan.starters).toEqual(["Decide"]);
    expect(plan.data.routines["seed-decide-0001"]).toBeUndefined();
    expect(plan.data.routines["back-decide-0003"].words).toBe("Decide");
    expect(plan.data.routines["seed-plan-0002"]).toBe(here.routines["seed-plan-0002"]);
    expect(plan.data.routines["back-plan-0004"].words).toBe("Plan a project (2)");
    expect(mergeLines(plan).starters).toBe("The backup’s starter routine “Decide” takes the place of the unused one here.");
  });

  it("the newer copy: version first, then the latest of its own dates; equal age keeps the one here", () => {
    expect(freshness({ createdAt: "2026-01-01T00:00:00Z", touchedAt: "2026-03-01T00:00:00Z" }).latest).toBe(Date.parse("2026-03-01T00:00:00Z"));
    expect(isNewer({ version: 2, createdAt: "2026-01-01T00:00:00Z" }, { createdAt: "2026-05-01T00:00:00Z" })).toBe(true);
    expect(isNewer({ sittings: [{ from: "2026-01-01T00:00:00Z", to: "2026-06-01T00:00:00Z" }] }, { touchedAt: "2026-05-01T00:00:00Z" })).toBe(true);
    const here = { ...emptyData(), threads: { t: { id: "t", name: "here", hidden: false, createdAt: "2026-01-01T00:00:00Z" } } };
    const incoming = { ...emptyData(), threads: { t: { id: "t", name: "there", hidden: false, createdAt: "2026-01-01T00:00:00Z" } } };
    const plan = planMerge(here, incoming);
    expect(plan.nothing).toBe(true);
    expect(plan.counts.earlier.same).toBe(1);
  });

  it("says what a backup holds, in the words the page uses", () => {
    expect(backupHolds(emptyData(), emptyWire())).toBe("This backup is empty.");
    expect(backupHolds(golden("p90-backup.json"))).toMatch(/^This backup has 3 routines and \d+ runs?\.$/);
  });
});
