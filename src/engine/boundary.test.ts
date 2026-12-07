/**
 * Mindstream slice 1: what the port promises about the engine's edges.
 *
 * - The engine imports nothing outside `src/engine/` (no Vue, Pinia, IndexedDB or app code), and no engine module
 *   imports `testing/`: those are copies of the runbook app's screen selectors, kept only as the ported tests' oracles.
 * - It ships no runbook-app library content. Since Goals slice 4 (roadmap Revision 58) the library holds Mindstream's own
 *   (the goals' skeletons, their ways of working and what their decisions lead to: `goal-…`, `way-…`, `part-…`); the runbook app's ids are refused.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { beginDraft, draftEdit } from './draft';
import { copyFromLibrary, library } from './library';
import { Env } from './run';
import { emptyData } from './types';

const engine = __dirname;
const modules = readdirSync(engine).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
const importsOf = (file: string) => [...readFileSync(join(engine, file), 'utf8').matchAll(/^\s*(?:import|export)[^'"]*from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1]);

describe('the engine’s edges', () => {
  it('every engine module imports only other engine modules, never testing/', () => {
    expect(modules.length).toBeGreaterThan(10);
    const outside = modules.flatMap((f) => importsOf(f).filter((p) => !/^\.\/[a-zA-Z]+$/.test(p)).map((p) => `${f} → ${p}`));
    expect(outside).toEqual([]);
  });

  it('ships Mindstream’s own library and none of the runbook app’s: a runbook-app id is refused, in Plan and in a draft', () => {
    const named = library().defs.map((d) => d.id);
    expect(named.length).toBeGreaterThan(0);
    expect(named.every((id) => /^(goal|way|part|review)-/.test(id))).toBe(true);
    const env: Env = { now: '2026-11-30T09:00:00.000Z', id: () => 'x1' };
    expect(copyFromLibrary(emptyData(), 'lib-find-out', env)).toMatchObject({ ok: false, reason: 'gone' });
    const d = { ...emptyData(), routines: { R: { id: 'R', words: 'Report', named: true, createdAt: env.now, items: [] } } };
    const b = beginDraft(d, 'R', env);
    expect(draftEdit(b.data, 'R', { seq: 'R', lib: 'lib-find-out' }, env)).toMatchObject({ ok: false, reason: 'gone' });
  });
});
