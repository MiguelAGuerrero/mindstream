// Roadmap Revision 79: a place (a name and a where) is one shape, copied by each tool. This holds every tool's link to
// that shape and to the one rule for what opens (src/engine/places.ts). A tool that grows a link of its own adds a
// case here. Expected values come from the decision, never from running the code.
import { describe, expect, it } from "vitest";
import { asPlace } from "./engine/places";
import { cleanArtifact } from "./handoff/handoffModel.js";
import { addLink, linksAt, setPadText, createPad } from "./thinkpad/domain/thinkPadModel.js";
import { normalizePad, buildPadSnapshot } from "./thinkpad/domain/padPersistenceMapper.js";

const env = () => {
  let n = 0;
  return { now: "2026-12-03T10:00:00.000Z", makeId: (p) => `${p}-${++n}` };
};

describe('the same shape in each tool', () => {
  it("a reply's artifact link is a place", () => {
    const link = cleanArtifact({ link: { name: ' Notes ', where: ' https://example.com/n ' } })?.link;
    expect(link).toEqual(asPlace({ name: 'Notes', where: 'https://example.com/n' }));
  });

  it("ThinkPad's link on a passage is a place, opened by the one rule", () => {
    const e = env();
    let pad = setPadText(createPad({ title: 'doc', now: e.now }, e), { text: 'See the study.' }, e);
    pad = addLink(pad, { selectionStart: 8, selectionEnd: 13, selectedText: 'study', href: ' https://example.com/study ' }, e);
    const [link] = linksAt(pad, null);
    expect(link).toMatchObject({ kind: 'url', href: 'https://example.com/study', name: 'https://example.com/study', where: 'https://example.com/study' });
  });

  it('ThinkPad keeps the name given with a link', () => {
    const e = env();
    let pad = setPadText(createPad({ title: 'doc', now: e.now }, e), { text: 'See the study.' }, e);
    pad = addLink(pad, { selectionStart: 8, selectionEnd: 13, selectedText: 'study', name: 'The 2019 study', where: 'https://example.com/study' }, e);
    expect(linksAt(pad, null)[0]).toMatchObject({ name: 'The 2019 study', where: 'https://example.com/study', href: 'https://example.com/study' });
  });

  it('ThinkPad refuses what the one rule would not open', () => {
    const e = env();
    const pad = setPadText(createPad({ title: 'doc', now: e.now }, e), { text: 'See the study.' }, e);
    for (const where of ['javascript:alert(1)', 'https://', 'https:x', 'www.example.com']) {
      expect(addLink(pad, { selectionStart: 8, selectionEnd: 13, selectedText: 'study', href: where }, e)).toBe(pad);
    }
  });

  it('a link stored before this is read as a place named by its address', () => {
    const e = env();
    let pad = setPadText(createPad({ title: 'doc', now: e.now }, e), { text: 'See the study.' }, e);
    pad = addLink(pad, { selectionStart: 8, selectionEnd: 13, selectedText: 'study', href: 'https://example.com/study' }, e);
    const snap = JSON.parse(JSON.stringify(buildPadSnapshot(pad)));
    const stored = (snap.thinkPad ?? snap.doc ?? snap).annotations?.find((a) => a.link);
    expect(stored).toBeTruthy();
    stored.link = { kind: 'url', href: 'https://example.com/study' }; // the old shape
    const back = normalizePad(snap, { now: e.now });
    expect(linksAt(back, null)[0]).toMatchObject({ href: 'https://example.com/study', name: 'https://example.com/study', where: 'https://example.com/study' });
  });
});
