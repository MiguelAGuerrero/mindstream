// Queue move-margin-starts-low: the move cards beside the page read from the top; a selected card lines up with its
// passage. Placement is a pure function of each card's passage position and height.
import { describe, expect, it } from "vitest";
import { stackCards } from "./moveLayout";

const card = (id, y, height = 100, resolved = false) => ({ id, y, height, resolved });

describe("move cards in the margin", () => {
  it("stack from the top, in passage order, whatever their passages' heights", () => {
    const { tops } = stackCards([card("a", 240), card("b", 520)]);
    expect(tops).toEqual({ a: 0, b: 108 });
  });

  it("put a card with no mark on the page (resolved, its text replaced) after the rest", () => {
    const { tops } = stackCards([card("r", Infinity, 40, true), card("a", 240)]);
    expect(tops).toEqual({ a: 0, r: 108 });
  });

  it("line the selected card up with its passage, the cards before it stacked just above it", () => {
    const { tops } = stackCards([card("a", 100), card("b", 400), card("c", 600)], { activeId: "b" });
    expect(tops).toEqual({ a: 282, b: 390, c: 498 });
  });

  it("push the selected card down when the cards before it would not fit above it", () => {
    const { tops } = stackCards([card("a", 10), card("b", 50)], { activeId: "b" });
    expect(tops).toEqual({ a: 0, b: 108 });
  });

  it("stack from the top when the selected card has no mark to line up with", () => {
    const { tops } = stackCards([card("a", 300), card("r", Infinity, 40, true)], { activeId: "r" });
    expect(tops).toEqual({ a: 0, r: 108 });
  });

  it("say where the stack ends", () => {
    expect(stackCards([card("a", 300)]).bottom).toBe(108);
    expect(stackCards([]).bottom).toBe(0);
  });
});
