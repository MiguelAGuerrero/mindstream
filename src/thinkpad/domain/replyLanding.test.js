// Replies landing as content in the thread that asked (slice 5).
import { describe, expect, it } from "vitest";
import { replyAsText } from "./replyText";
import { proseFromPadText } from "./decomposeReturn";
import { createPad, setPadText, enterReflect, drillIntoSpan, padForThread, landReplyInto, hasLanded } from "./padDomain";
import { makeTestEnv } from "./__testkit__";

describe("a reply as text", () => {
  it("lays out the line, the artifact's words, the link and the notes", () => {
    const text = replyAsText({ outcome: "resolved", text: "Booked", artifact: { words: "Booked\nThe 9:40 train.", link: { name: "Ticket", where: "https://rail.example/t/1" } }, notes: ["Time: about 20 min, one sitting"] }, { from: "Focus" });
    expect(text).toBe("From Focus: Booked\nBooked\nThe 9:40 train.\nTicket: https://rail.example/t/1\n- Time: about 20 min, one sitting");
  });

  it("writes a link as its name and address (one that does not open stays words), says a question as one, and lands nothing for an empty abandon", () => {
    expect(replyAsText({ outcome: "resolved", artifact: { link: { name: "Notes", where: "javascript:alert(1)" } } }, { from: "Focus" })).toBe("From Focus\nNotes: javascript:alert(1)");
    expect(replyAsText({ outcome: "question", text: "Which week?" }, { from: "Focus" })).toBe("Focus asks back: Which week?");
    expect(replyAsText({ outcome: "abandoned" })).toBe("");
  });
});

describe("what a routine wrote (Revision 65)", () => {
  it("starts its sections in a paragraph of their own, under the line", () => {
    const reply = { outcome: "resolved", text: "2 of 2 written", artifact: { words: "# Health\n\n6\n\n# Work\n\n4" } };
    expect(replyAsText(reply, { from: "Focus" })).toBe("From Focus: 2 of 2 written\n\n# Health\n\n6\n\n# Work\n\n4");
  });
});

describe("landing in the thread", () => {
  it("writes once, after what is there", () => {
    const env = makeTestEnv();
    let pad = createPad({ title: "doc", now: env.now }, env);
    pad = setPadText(pad, { text: "alpha beta" }, env);
    pad = enterReflect(pad, {}, env);
    const d = drillIntoSpan(pad, { parentThreadId: null, title: "Why beta?", selectionStart: 6, selectionEnd: 10, selectedText: "beta" }, env);
    pad = setPadText(d.pad, { padLocator: d.frame.id, text: "a thought" }, env);
    const landed = landReplyInto(pad, { threadId: d.frame.id, handoffId: "ho:1", text: "From Focus: done" }, env);
    expect(padForThread(landed, d.frame.id).text).toBe("a thought\n\nFrom Focus: done");
    expect(hasLanded(landed, "ho:1")).toBe(true);
    expect(landReplyInto(landed, { threadId: d.frame.id, handoffId: "ho:1", text: "again" }, env)).toBe(landed);
    expect(landReplyInto(pad, { threadId: "nope", handoffId: "ho:2", text: "x" }, env)).toBe(pad);
  });

  it("suggests the pad's prose as the reply's words, leaving list lines to the steps", () => {
    expect(proseFromPadText("I think it is the stairs.\n- measure them\n\n\n\nThen decide.")).toBe("I think it is the stairs.\n\nThen decide.");
  });
});
