import { describe, it, expect } from "vitest";
import { wordsOf, wordIndexAt, tapPick, snapPick, nudgePick, isWholeBlock } from "./spanPick";

const text = "I have stalled for a month. Sleep has been poor, maybe five hours, and deloads were skipped. Diet is fine.";
const block = { start: 10, end: 10 + text.length, text };
const at = (word) => block.start + text.indexOf(word);

describe("spanPick", () => {
  it("splits a block into absolute word ranges", () => {
    const w = wordsOf(block);
    expect(w[0]).toEqual({ start: 10, end: 11, text: "I" });
    expect(wordIndexAt(w, at("Sleep") + 2)).toBe(6);
    expect(wordIndexAt(w, at("Sleep") - 1)).toBe(5); // the space before belongs to the word before
  });

  it("first tap picks the sentence under the finger", () => {
    const p = tapPick(null, block, at("poor"));
    expect(p.text).toBe("Sleep has been poor, maybe five hours, and deloads were skipped.");
    expect(p.unit).toBe("sentence");
  });

  it("tap inside the pick narrows to a word, then another tap stretches to it", () => {
    let p = tapPick(null, block, at("poor"));
    p = tapPick(p, block, at("Sleep"));
    expect(p.text).toBe("Sleep");
    expect(p.unit).toBe("word");
    p = tapPick(p, block, at("poor"));
    expect(p.text).toBe("Sleep has been poor,");
    expect(p.unit).toBe("range");
    p = tapPick(p, block, at("five"));
    expect(p.text).toBe("five"); // a new anchor
  });

  it("stretching works backwards too", () => {
    let p = tapPick(null, block, at("poor"));
    p = tapPick(p, block, at("hours"));
    p = tapPick(p, block, at("maybe"));
    expect(p.text).toBe("maybe five hours,");
  });

  it("a tap outside a sentence pick moves to that sentence", () => {
    let p = tapPick(null, block, at("poor"));
    p = tapPick(p, block, at("Diet"));
    expect(p.text).toBe("Diet is fine.");
  });

  it("a tap in another block starts over there", () => {
    const other = { start: 500, end: 512, text: "Second idea." };
    const p = tapPick(tapPick(null, block, at("poor")), other, 503);
    expect(p.text).toBe("Second idea.");
  });

  it("snaps to phrase, sentence and the whole block", () => {
    let p = tapPick(tapPick(null, block, at("five")), block, at("five"));
    expect(snapPick(p, "phrase").text).toBe("maybe five hours,");
    expect(snapPick(p, "sentence").text).toBe("Sleep has been poor, maybe five hours, and deloads were skipped.");
    const all = snapPick(p, "block");
    expect(all.text).toBe(text);
    expect(isWholeBlock(all)).toBe(true);
    expect(isWholeBlock(p)).toBe(false);
    expect(snapPick(all, "word").text).toBe("I");
    expect(snapPick(all, "phrase").text).toBe("I have stalled for a month.");
  });

  it("nudges each edge by one word and stops at the ends", () => {
    let p = snapPick(tapPick(tapPick(null, block, at("five")), block, at("five")), "phrase"); // "maybe five hours,"
    p = nudgePick(p, "start", -1);
    expect(p.text).toBe("poor, maybe five hours,");
    p = nudgePick(p, "end", -1);
    expect(p.text).toBe("poor, maybe five");
    const one = tapPick(tapPick(null, block, at("I ")), block, block.start);
    expect(one.text).toBe("I");
    expect(nudgePick(one, "start", -1)).toBe(one);
    expect(nudgePick(one, "end", -1)).toBe(one);
  });

  it("an empty block gives no pick", () => {
    expect(tapPick(null, { start: 0, end: 3, text: "   " }, 1)).toBe(null);
  });
});
