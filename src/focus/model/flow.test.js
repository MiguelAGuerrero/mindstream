// Writing straight through a run (Revision 109): Enter goes on where going on needs nothing but writing.
import { describe, expect, it } from "vitest";
import { goesOn, isListField, itemsOf, keyAt, readingOf } from "./flow.js";

const step = (over = {}) => ({ next: "next", canBack: true, nextOwes: [], decision: null, ...over });
const text = { list: false };
const list = { list: true };

describe("Enter at a step", () => {
  it("goes on from a text field with words in it, and does nothing in an empty one", () => {
    expect(keyAt(step(), { key: "Enter", field: text, text: "Thinking in Systems", atEnd: true })).toBe("next");
    expect(keyAt(step(), { key: "Enter", field: text, text: "  ", atEnd: true })).toBe("none");
  });

  it("makes a line break with Shift, and leaves typing alone while a word is being composed", () => {
    expect(keyAt(step(), { key: "Enter", shift: true, field: text, text: "a" })).toBe("type");
    expect(keyAt(step(), { key: "Enter", composing: true, field: text, text: "a" })).toBe("type");
  });

  it("moves to the step's next field before going on", () => {
    expect(keyAt(step(), { key: "Enter", field: text, text: "41", index: 0, count: 2 })).toBe("field");
    expect(keyAt(step(), { key: "Enter", field: text, text: "words", index: 1, count: 2 })).toBe("next");
  });

  it("in a list starts the next item, and on an empty last line ends the list and goes on", () => {
    expect(keyAt(step(), { key: "Enter", field: list, text: "Stocks?", atEnd: true })).toBe("type");
    expect(keyAt(step(), { key: "Enter", field: list, text: "Stocks?\n", atEnd: true })).toBe("next");
    expect(keyAt(step(), { key: "Enter", field: list, text: "Stocks?\nFlows?", atEnd: false })).toBe("type");
  });

  it("does nothing on an empty line of a list with no items yet (Next gives an empty list)", () => {
    expect(keyAt(step(), { key: "Enter", field: list, text: "", atEnd: true })).toBe("none");
    expect(keyAt(step(), { key: "Enter", field: list, text: "\n", atEnd: true })).toBe("none");
  });

  it("opens the review at the run's last step, never ending the run itself", () => {
    expect(keyAt(step({ next: "done" }), { key: "Enter", field: text, text: "Look for the loop first" })).toBe("review");
  });

  it("never passes a decision, a wait, a part to pick, a step broken down being closed, or a step that asks first", () => {
    const at = (over) => keyAt(step(over), { key: "Enter", field: text, text: "words" });
    expect(at({ decision: { options: ["Yes", "No"] } })).toBe("none");
    expect(at({ next: "itsHappened" })).toBe("none");
    expect(at({ next: "take" })).toBe("none");
    expect(at({ next: "edge" })).toBe("none");
    expect(at({ returned: true })).toBe("none");
    expect(at({ nextOwes: ["claim"] })).toBe("none");
  });
});

describe("Backspace at a step", () => {
  it("goes back from an empty first field with the caret at its start, once per press", () => {
    expect(keyAt(step(), { key: "Backspace", field: text, text: "", atStart: true })).toBe("back");
    expect(keyAt(step(), { key: "Backspace", repeat: true, field: text, text: "", atStart: true })).toBe("type");
  });

  it("only deletes when there is something to delete, in a later field, or with no step to go back to", () => {
    expect(keyAt(step(), { key: "Backspace", field: text, text: "a", atStart: false })).toBe("type");
    expect(keyAt(step(), { key: "Backspace", field: text, text: "", atStart: true, index: 1, count: 2 })).toBe("type");
    expect(keyAt(step({ canBack: false }), { key: "Backspace", field: text, text: "", atStart: true })).toBe("type");
  });
});

describe("how what is typed is read", () => {
  it("reads a list one a line, bullets dropped, and says how many", () => {
    expect(itemsOf("- Stocks?\n\n• Flows?\n")).toEqual(["Stocks?", "Flows?"]);
    expect(readingOf(list, "Stocks?\nFlows?")).toBe("Read as a list of 2 · one a line");
    expect(readingOf(list, "")).toBe("A list · one a line");
    expect(readingOf(text, "A claim")).toBe("Read as text");
    expect(readingOf(text, "")).toBe("");
  });

  it("says whether a press of Next goes on by writing alone", () => {
    expect(goesOn(step())).toBe("next");
    expect(goesOn(step({ next: "done" }))).toBe("review");
    expect(goesOn(step({ next: "itsHappened" }))).toBe("none");
    expect(goesOn(null)).toBe("none");
  });
});

describe("which fields are read one a line", () => {
  it("a list a For every goes through, or a value named as a plural; anything else is text", () => {
    expect(isListField({ name: "x", list: true })).toBe(true);
    expect(isListField({ name: "chapters" })).toBe(true);
    expect(isListField({ name: "main ideas" })).toBe(true);
    expect(isListField({ name: "book" })).toBe(false);
    expect(isListField({ name: "takeaway" })).toBe(false);
  });
});

describe("with write straight through off", () => {
  it("Enter and Backspace are only typing: a new line, a deleted character; only Next goes on", () => {
    const off = (over) => keyAt(step(), { flow: false, ...over });
    expect(off({ key: "Enter", field: text, text: "Thinking in Systems", atEnd: true })).toBe("type");
    expect(off({ key: "Enter", field: list, text: "Stocks?\n", atEnd: true })).toBe("type");
    expect(off({ key: "Backspace", field: text, text: "", atStart: true })).toBe("type");
    expect(off({ key: "Enter", field: text, text: "41", index: 0, count: 2 })).toBe("type");
  });
});

