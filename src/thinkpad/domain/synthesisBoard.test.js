// The synthesis board (Revision 56): a view of the synthesis thread's text.
import { describe, expect, it } from "vitest";
import {
  createPad, setPadText, padForThread, enterReflect, startSynthesis, quoteInto,
  writeSynthesisBoard, setSynthesisThesis,
} from "./padDomain";
import { boardMaterial, quotedTimes, readBoard, boardText, placeQuote, addLine, renameTheme, removeItem, removeTheme, quoteCounts, paragraphsOf } from "./synthesisBoard";
import { buildPadSnapshot, normalizePad } from "./padPersistenceMapper";
import { makeTestEnv } from "./__testkit__";

const DUMP = "Overload matters most.\n\nVolume drives growth.\n\nBad knee: deep squats hurt.";

function synthesis(env) {
  let pad = createPad({ title: "How do I build a program?", now: env.now }, env);
  pad = setPadText(pad, { text: DUMP }, env);
  pad = enterReflect(pad, {}, env);
  const { pad: next, frame } = startSynthesis(pad, {}, env);
  return { pad: next, threadId: frame.id };
}
const sources = (pad) => padForThread(pad, null).ideas.map((i) => ({ id: i.id, text: i.text }));
const thread = (pad, id) => padForThread(pad, id);

describe("synthesis board", () => {
  it("reads paragraphs with offsets", () => {
    expect(paragraphsOf("a\n\n  b c\n\nd")).toEqual([
      { start: 0, end: 1, text: "a" }, { start: 5, end: 8, text: "b c" }, { start: 10, end: 11, text: "d" },
    ]);
  });

  it("reads themes, quotes and written lines from the thread's text", () => {
    const env = makeTestEnv();
    let { pad, threadId } = synthesis(env);
    const [a] = sources(pad);
    pad = quoteInto(pad, { threadId, sourceIdeaId: a.id }, env);
    pad = setPadText(pad, { padLocator: threadId, text: `Loose note\n\n# Load\n\n${thread(pad, threadId).text.split("\n\n").pop()}\n\nThey go together.` }, env);
    const board = readBoard(thread(pad, threadId));
    expect(board.loose).toEqual([{ kind: "line", text: "Loose note" }]);
    expect(board.themes).toHaveLength(1);
    expect(board.themes[0].name).toBe("Load");
    expect(board.themes[0].items[0]).toMatchObject({ kind: "quote", text: "Overload matters most.", sourceId: a.id });
    expect(board.themes[0].items[1]).toEqual({ kind: "line", text: "They go together." });
  });

  it("writes a quote under a new theme with a snapshot link, and the same paragraph under two themes", () => {
    const env = makeTestEnv();
    let { pad, threadId } = synthesis(env);
    const [a, b] = sources(pad);
    let board = readBoard(thread(pad, threadId));
    board = placeQuote(board, { source: a, newTheme: "Load" });
    board = placeQuote(board, { source: b, themeIndex: 0 });
    board = placeQuote(board, { source: a, newTheme: "Recovery" });
    pad = writeSynthesisBoard(pad, { threadId, board }, env);
    const doc = thread(pad, threadId);
    expect(doc.text).toBe("# Load\n\nOverload matters most.\n\nVolume drives growth.\n\n# Recovery\n\nOverload matters most.");
    const quotes = doc.annotations.filter((q) => q.link?.quote);
    expect(quotes).toHaveLength(3);
    for (const q of quotes) expect(doc.text.slice(q.selectionStart, q.selectionEnd)).toBe(q.selectedText);
    expect(quotes.map((q) => q.link.ideaId)).toEqual([a.id, b.id, a.id]);
    const again = readBoard(doc);
    expect(quoteCounts(again).get(a.id)).toBe(2);
    expect(again.themes.map((t) => t.items.length)).toEqual([2, 1]);
  });

  it("keeps a quote's annotation when the board is rearranged, and drops it when taken off", () => {
    const env = makeTestEnv();
    let { pad, threadId } = synthesis(env);
    const [a, b] = sources(pad);
    let board = placeQuote(placeQuote(readBoard(thread(pad, threadId)), { source: a, newTheme: "Load" }), { source: b, themeIndex: 0 });
    pad = writeSynthesisBoard(pad, { threadId, board }, env);
    board = readBoard(thread(pad, threadId));
    const ids = board.themes[0].items.map((i) => i.annotationId);
    board = addLine(renameTheme(board, { themeIndex: 0, name: "Training load" }), { themeIndex: 0, text: "Volume is how overload is reached." });
    pad = writeSynthesisBoard(pad, { threadId, board }, env);
    let doc = thread(pad, threadId);
    expect(doc.text).toBe("# Training load\n\nOverload matters most.\n\nVolume drives growth.\n\nVolume is how overload is reached.");
    expect(readBoard(doc).themes[0].items.slice(0, 2).map((i) => i.annotationId)).toEqual(ids);
    pad = writeSynthesisBoard(pad, { threadId, board: removeItem(readBoard(doc), { themeIndex: 0, itemIndex: 0 }) }, env);
    doc = thread(pad, threadId);
    expect(doc.annotations.filter((q) => q.link?.quote).map((q) => q.id)).toEqual([ids[1]]);
  });

  it("removing a theme keeps its items", () => {
    const board = { loose: [], themes: [{ name: "A", items: [{ kind: "line", text: "x" }] }, { name: "B", items: [{ kind: "line", text: "y" }] }] };
    expect(boardText(removeTheme(board, { themeIndex: 1 }))).toBe("# A\n\nx\n\ny");
    expect(boardText(removeTheme(board, { themeIndex: 0 }))).toBe("x\n\n# B\n\ny");
  });

  it("returns the same pad when nothing changed or it is not a synthesis", () => {
    const env = makeTestEnv();
    const { pad, threadId } = synthesis(env);
    expect(writeSynthesisBoard(pad, { threadId, board: readBoard(thread(pad, threadId)) }, env)).toBe(pad);
    expect(writeSynthesisBoard(pad, { threadId: "nope", board: { loose: [], themes: [] } }, env)).toBe(pad);
    expect(setSynthesisThesis(pad, { threadId: "nope", text: "x" }, env)).toBe(pad);
  });

  it("offers each paragraph, and words marked with a move inside one, as material", () => {
    const level = {
      frozenIdeas: [{ id: "i1", text: "Sleep is poor. Diet is fine." }, { id: "i2", text: "Switch programs?" }],
      annotations: [
        { id: "m1", selectionStart: 0, selectionEnd: 14, selectedText: "Sleep is poor.", tag: "question" },
        { id: "m2", selectionStart: 30, selectionEnd: 46, selectedText: "Switch programs?", tag: "expand" }, // the whole paragraph
        { id: "syn", selectionStart: 0, selectionEnd: 46, selectedText: "x", synthesis: true },
        { id: "h", selectionStart: 15, selectionEnd: 28, selectedText: "Diet is fine.", hidden: true },
      ],
    };
    expect(boardMaterial(level, { synthesisAnnotationId: "syn" })).toEqual([
      { key: "p:i1", sourceId: "i1", text: "Sleep is poor. Diet is fine.", tag: null },
      { key: "s:m1", sourceId: "i1", text: "Sleep is poor.", tag: "question" },
      { key: "p:i2", sourceId: "i2", text: "Switch programs?", tag: null },
    ]);
    const board = placeQuote(placeQuote({ loose: [], themes: [] }, { source: { id: "i1", text: "Sleep is poor." }, newTheme: "A" }), { source: { id: "i1", text: "Sleep is poor." }, themeIndex: 0 });
    expect(quotedTimes(board).get("Sleep is poor.")).toBe(2);
  });

  it("keeps the thesis being written, and it survives a save and load", () => {
    const env = makeTestEnv();
    let { pad, threadId } = synthesis(env);
    pad = setSynthesisThesis(pad, { threadId, text: "Recovery first." }, env);
    expect(setSynthesisThesis(pad, { threadId, text: "Recovery first." }, env)).toBe(pad);
    const loaded = normalizePad(JSON.parse(JSON.stringify(buildPadSnapshot(pad))), { now: env.now });
    expect(loaded.threads.find((t) => t.id === threadId).thesisDraft).toBe("Recovery first.");
  });
});
