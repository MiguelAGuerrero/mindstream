// A routine written as sentences (Revision 100): read, written into the engine, printed back.
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb, outOf, isRef } from "../engine/run";
import { namesIn } from "../engine/values";
import { emptyData } from "../engine/types";
import { library } from "../engine/library";
import { indentLines, linkedLine, pluralsOf, printNotation, readNotation, singularsOf, writeNotation } from "./notation";
import { keptForLines, writeLocal } from "./fromSteps";

describe("indenting lines", () => {
  const text = "For each {x}:\n Do {x}\n   Then rest\nWrap up";
  it("snaps an odd indent up to the next two spaces, and an even one in by two", () => {
    expect(indentLines(text, 15, 15, 1).text).toBe("For each {x}:\n  Do {x}\n   Then rest\nWrap up");
    expect(indentLines(text, 24, 24, 1).text).toBe("For each {x}:\n Do {x}\n    Then rest\nWrap up");
    expect(indentLines("Do\n  Then", 5, 5, 1).text).toBe("Do\n    Then");
  });

  it("snaps an odd indent down to the two spaces below on Outdent, and a tab counts two", () => {
    expect(indentLines(text, 24, 24, -1).text).toBe("For each {x}:\n Do {x}\n  Then rest\nWrap up");
    expect(indentLines(text, 15, 15, -1).text).toBe("For each {x}:\nDo {x}\n   Then rest\nWrap up");
    expect(indentLines("Do\n\t\tThen", 4, 4, -1).text).toBe("Do\n  Then");
    expect(indentLines("Do", 1, 1, -1).text).toBe("Do");
  });

  it("moves every line the selection touches, leaving blank lines blank", () => {
    expect(indentLines("a\n b\n\n   c", 0, 9, 1).text).toBe("  a\n  b\n\n    c");
  });

  it("keeps the caret on the same letter, or after the indent when it was inside it", () => {
    expect(indentLines(text, 17, 17, 1).caret).toBe(18); // after "Do", one space added
    expect(indentLines(text, 14, 14, 1).caret).toBe(16); // at the start of the line: after the new indent
    expect(indentLines(text, 17, 17, -1).caret).toBe(16);
  });

  it("keeps a selection across the lines it moved, so Indent can be pressed again", () => {
    const r = indentLines(text, 17, 29, 1); // from after "Do" to after "Then"
    expect(r.text.slice(r.caret, r.end)).toBe(" {x}\n    Then");
    const again = indentLines(r.text, r.caret, r.end, 1);
    expect(again.text).toBe("For each {x}:\n    Do {x}\n      Then rest\nWrap up");
  });
});

const BOOK = ["Pick a {book}", "Break {book} into {chunks}", "For every chunk:", "  Read the {chunk} and write its {main idea}", "  Write one {question} it raises", "Join the {main ideas} into {notes}"].join("\n");

function world() {
  let n = 0;
  const env = () => ({ now: "2026-12-07T09:00:00.000Z", id: () => `x${++n}` });
  const d = emptyData();
  const made = runVerb(d, { kind: "new", words: "Read a book" }, env());
  const apply = (data, seq, edit) => {
    const ids = [];
    const e = env();
    const r = editRoutine(data, seq, edit, { now: e.now, id: () => (ids.push(e.id()), ids[ids.length - 1]) });
    return { ...r, ids };
  };
  return { data: made.data, id: made.routineId, apply };
}

const shape = (data, seq) =>
  readRoutine(data, seq).items.map((i) => {
    if (!isRef(i)) return [i.text, outOf(i) ?? null];
    const sub = readRoutine(data, i.ref);
    return [`each ${sub.each.item} in ${sub.each.list}`, shape(data, sub.id)];
  });

describe("plurals", () => {
  it("are matched both ways, for words and names of several words", () => {
    expect(pluralsOf("chunk")).toContain("chunks");
    expect(pluralsOf("story")).toContain("stories");
    expect(pluralsOf("main idea")).toContain("main ideas");
    expect(pluralsOf("criterion")).toContain("criteria");
    expect(singularsOf("chunks")).toContain("chunk");
    expect(singularsOf("stories")).toContain("story");
  });
});

describe("reading lines", () => {
  it("declares a value where it first appears, uses it after, and finds the list a loop goes through by its plural", () => {
    const r = readNotation(BOOK);
    expect(r.problems).toEqual([]);
    expect(r.tree).toEqual([
      { kind: "step", line: "Pick a {book}", words: "Pick a book", gives: "book" },
      { kind: "step", line: "Break {book} into {chunks}", words: "Break {book} into chunks", gives: "chunks" },
      {
        kind: "each",
        n: 2,
        line: "For every chunk:",
        item: "chunk",
        list: "chunks",
        children: [
          { kind: "step", line: "Read the {chunk} and write its {main idea}", words: "Read the {chunk} and write its main idea", gives: "main idea" },
          { kind: "step", line: "Write one {question} it raises", words: "Write one question it raises", gives: "question" },
        ],
      },
      { kind: "step", line: "Join the {main ideas} into {notes}", words: "Join the {main idea} into notes", gives: "notes" },
    ]);
    expect(r.gives).toBe("notes");
    expect(r.lines[1].parts.map((p) => p.kind)).toEqual(["text", "used", "text", "declared"]);
    expect(r.lines[5].notes[0]).toEqual({ name: "main ideas", kind: "used", text: "every main idea the loop wrote" });
  });

  it("reads the other ways of writing a loop", () => {
    expect(readNotation("List the {chapters}\nFor each of the chapters:\n  Read {chapter}").tree[1]).toMatchObject({ item: "chapter", list: "chapters" });
    expect(readNotation("List the {parts}\nFor each piece in {parts}:\n  Sand the {piece}").tree[1]).toMatchObject({ item: "piece", list: "parts" });
    expect(readNotation("List the {stories}\neach story\n  Tell {story}").tree[1]).toMatchObject({ item: "story", list: "stories" });
  });

  it("nests a loop inside a loop, going through a list the outer loop's line wrote", () => {
    const r = readNotation(["Pick a {feature}", "State {expectations}", "For each {expectation}:", "  Run through {expectation} and identify {issues}", "  For each {issue}:", "    Fix it"].join("\n"));
    expect(r.problems).toEqual([]);
    expect(r.tree[2]).toMatchObject({ item: "expectation", list: "expectations", children: [{ gives: "issues" }, { kind: "each", item: "issue", list: "issues", children: [{ words: "Fix it" }] }] });
  });

  it("reads any deeper indent as one level in, one space or four, and a line back at an earlier indent as that level", () => {
    const lines = (pad1, pad2) => ["State {expectations}", "For each {expectation}:", `${pad1}Run through {expectation} and identify {issues}`, `${pad1}For each {issue}:`, `${pad2}Fix it`, "Wrap up"].join("\n");
    for (const [a, b] of [[" ", "   "], ["    ", "        "], ["\t", "\t\t"], [" ", "  "]]) {
      const r = readNotation(lines(a, b));
      expect(r.problems).toEqual([]);
      expect(r.lines.map((l) => l.level)).toEqual([0, 0, 1, 1, 2, 0]);
    }
  });

  it("flags a loop with no list above it, and keeps it from being saved", () => {
    const r = readNotation("For every banana:\n  Peel it");
    expect(r.blocking).toBe(true);
    expect(r.problems[0].text).toMatch(/No list of these above/);
  });

  it("flags a line indented under a plain step, without blocking", () => {
    const r = readNotation("Write a {plan}\n  Then rest");
    expect(r.blocking).toBe(false);
    expect(r.problems[0].text).toMatch(/Only a “For every …:”, “In any order:” or “To …:” line/);
    expect(r.tree.map((x) => x.words)).toEqual(["Write a plan", "Then rest"]);
  });

  it("writes one new value a line, and says the second is asked for", () => {
    const r = readNotation("Compare {pros} and {cons}");
    expect(r.tree[0]).toMatchObject({ words: "Compare pros and {cons}", gives: "pros" });
    expect(r.problems[0]).toMatchObject({ blocking: false });
  });

  it("reads what the routine takes from a first Takes line: in scope from the top, used, never written", () => {
    const r = readNotation("Takes {aim}\nList the questions {aim} raises → {questions}\nName the one {aim} most depends on → {key question}");
    expect(r.problems).toEqual([]);
    expect(r.takes).toEqual(["aim"]);
    expect(r.tree).toEqual([
      { kind: "step", line: "List the questions {aim} raises → {questions}", words: "List the questions {aim} raises", gives: "questions" },
      { kind: "step", line: "Name the one {aim} most depends on → {key question}", words: "Name the one {aim} most depends on", gives: "key question" },
    ]);
    expect(r.lines[0]).toMatchObject({ kind: "takes", parts: [{ text: "Takes ", kind: "text" }, { text: "aim", kind: "declared" }] });
    expect(r.lines[1].parts.find((p) => p.text === "aim").kind).toBe("used");
    expect(readNotation("Takes {aim} and {question}\nWrite {notes} on {aim} and {question}").takes).toEqual(["aim", "question"]);
    expect(readNotation("Takes {aim}, {question} and {criterion}\nWrite {notes}").takes).toEqual(["aim", "question", "criterion"]);
    // Nothing taken: none. What it takes is never what it gives by default.
    expect(readNotation(BOOK).takes).toEqual([]);
    expect(readNotation("Takes {aim}").gives).toBe("");
    expect(readNotation("Takes {aim}\nUse {aim}").gives).toBe("");
  });

  it("flags a Takes line that is not the first, or names nothing", () => {
    expect(readNotation("Pick a {book}\nTakes {aim}").problems[0]).toMatchObject({ blocking: true, text: expect.stringMatching(/first line/) });
    expect(readNotation("Takes\nPick a {book}").blocking).toBe(true);
  });

  it("takes what it gives from a Gives line, or an arrow", () => {
    expect(readNotation("Pick a {book}\nWrite {notes}\nGives {book}").gives).toBe("book");
    expect(readNotation("Gives {nothing}").blocking).toBe(true);
    expect(readNotation("Choose one → {pick}").tree[0]).toMatchObject({ words: "Choose one", gives: "pick" });
  });
});

describe("reading lines where values are already in hand (Focus's Break down)", () => {
  it("a known value is used, not written again; a For every can go over a known list", () => {
    const r = readNotation("For every test:\n  Run {test} against {build}\n  Note what {broke}", { known: ["tests", "build"] });
    expect(r.blocking).toBe(false);
    expect(r.tree[0]).toMatchObject({ kind: "each", item: "test", list: "tests" });
    const run = r.tree[0].children[0];
    expect(run).toMatchObject({ words: "Run {test} against {build}" });
    expect(run.gives).toBeUndefined();
    expect(r.lines[1].notes.find((n) => n.name === "build")).toMatchObject({ kind: "used", text: "already in this run" });
    expect(r.lines[0].notes[0].text).toBe("each of tests, already in this run");
  });

  it("a known value is never what the lines give", () => {
    expect(readNotation("Read {notes}", { known: ["notes"] }).gives).toBe("");
  });
});

describe("routines written inside the lines, and lines that run one (Revision 107)", () => {
  const LINES = "To test a {feature}:\n  Open {feature}\n  Note the {result}\nList the {tests}\nFor every test:\n  Test the {test}\nSum up the {results} into a {verdict}";

  it("a “To …:” block is a routine of the lines; a line saying its words runs it, handed its value", () => {
    const r = readNotation(LINES, { inline: true });
    expect(r.blocking).toBe(false);
    expect(r.tree[0]).toMatchObject({ kind: "def", key: "test {}", name: "Test a feature", takes: ["feature"], gives: "result" });
    expect(r.tree[0].children.map((c) => c.words)).toEqual(["Open {feature}", "Note the result"]);
    const loop = r.tree.find((n) => n.kind === "each");
    expect(loop.children[0]).toMatchObject({ kind: "call", def: "test {}", words: "Test a feature", with: [{ input: "feature", name: "test" }], gives: "result" });
    // What it gives each round is collected after the loop, as any value written inside it.
    expect(r.tree.at(-1)).toMatchObject({ kind: "step", words: "Sum up the {result} into a verdict", gives: "verdict" });
    expect(r.gives).toBe("verdict");
    expect(r.lines.find((l) => l.kind === "call").notes[0]).toMatchObject({ kind: "call", text: "runs the routine written at line 1" });
  });

  it("a routine can be written after the line that runs it; one given its own name needs no handing over", () => {
    const r = readNotation("List the {features}\nFor every feature:\n  Test {feature}\nTo test {feature}:\n  Try {feature}", { inline: true });
    expect(r.blocking).toBe(false);
    expect(r.tree[1].children[0]).toMatchObject({ kind: "call", with: [] });
  });

  it("a kept routine is run by its words; one written in the lines comes first", () => {
    const routines = [{ id: "r1", words: "Pack for the trip", takes: [], gives: ["bag"] }, { id: "r2", words: "Test a feature", takes: ["feature"], gives: [] }];
    const r = readNotation("Pack for a trip\nWear the {bag}", { routines });
    expect(r.tree[0]).toMatchObject({ kind: "call", routine: "r1", gives: "bag" });
    expect(r.lines[1].parts.find((p) => p.text === "bag").kind).toBe("used");
    // Written in the lines, "Test the {test}" runs that one, not the kept "Test a feature".
    expect(readNotation(LINES, { inline: true, routines }).tree[2].children[0].def).toBe("test {}");
    // Kept, and what it takes is braced where its words name it.
    const kept = readNotation("List the {logins}\nFor every login:\n  Test the {login}", { routines });
    expect(kept.tree[1].children[0]).toMatchObject({ kind: "call", routine: "r2", with: [{ input: "feature", name: "login" }] });
  });

  it("says what is wrong: a value nothing writes, and a block where blocks can't be written yet", () => {
    expect(readNotation("To test {feature}:\n  Try {feature}\nTest {nothing}", { inline: true }).problems.map((p) => p.text)).toContain("Nothing above writes “nothing”.");
    expect(readNotation("To warm up:\n  Stretch\nWarm up").problems[0].text).toMatch(/Focus's Break down/);
  });
});

describe("writing lines into a routine", () => {
  it("makes the routine say them: values on their steps, the loop as a For each, what it gives declared", () => {
    const { data, id, apply } = world();
    const w = writeNotation(data, id, readNotation(BOOK), apply);
    expect(w.ok).toBe(true);
    expect(shape(w.data, id)).toEqual([
      ["Pick a book", "book"],
      ["Break {book} into chunks", "chunks"],
      ["each chunk in chunks", [["Read the {chunk} and write its main idea", "main idea"], ["Write one question it raises", "question"]]],
      ["Join the {main idea} into notes", "notes"],
    ]);
    // A step that writes a value does not ask for it.
    expect(namesIn(readRoutine(w.data, id).items[0].text)).toEqual([]);
    expect(readRoutine(w.data, id).sig).toEqual({ takes: [], gives: ["notes"] });
    expect(printNotation(w.data, id, w.said).text).toBe(BOOK);
  });

  it("keeps the steps whose words did not change, rewords one in place, and adds and removes the rest", () => {
    const { data, id, apply } = world();
    const first = writeNotation(data, id, readNotation(BOOK), apply);
    const before = readRoutine(first.data, id).items.map((i) => i.id);
    const changed = BOOK.replace("Pick a {book}", "Choose a {book}").replace("Join the {main ideas} into {notes}", "Join the {main ideas} into {notes}\nName one {next step}");
    const w = writeNotation(first.data, id, readNotation(changed), apply);
    expect(w.ok).toBe(true);
    const after = readRoutine(w.data, id).items.map((i) => i.id);
    expect(after.slice(0, 4)).toEqual(before);
    expect(readRoutine(w.data, id).items[0].text).toBe("Choose a book");
    expect(after).toHaveLength(5);
    expect(readRoutine(w.data, id).sig.gives).toEqual(["next step"]);
    const back = writeNotation(w.data, id, readNotation("Pick a {book}"), apply);
    expect(shape(back.data, id)).toEqual([["Pick a book", "book"]]);
  });

  it("declares what a Takes line names as what the routine takes", () => {
    const { data, id, apply } = world();
    const w = writeNotation(data, id, readNotation("Takes {aim}\nList the questions {aim} raises → {questions}"), apply);
    expect(w.ok).toBe(true);
    expect(readRoutine(w.data, id).sig).toEqual({ takes: ["aim"], gives: ["questions"] });
    expect(readRoutine(w.data, id).items[0].text).toBe("List the questions {aim} raises");
    expect(printNotation(w.data, id, w.said).text).toBe("Takes {aim}\nList the questions {aim} raises → {questions}");
  });

  it("writes nothing while a problem blocks it", () => {
    const { data, id, apply } = world();
    expect(writeNotation(data, id, readNotation("For every banana:\n  Peel it"), apply)).toMatchObject({ ok: false, data });
  });
});

describe("printing a routine", () => {
  it("braces the value a step writes where its words say it, else after an arrow", () => {
    const { data, id, apply } = world();
    let d = data;
    const step = (text, name) => {
      d = apply(d, id, { kind: "addStep", text }).data;
      const item = readRoutine(d, id).items.at(-1).id;
      if (name) d = apply(d, id, { kind: "gives", item, name }).data;
    };
    step("List the chapters", "chapters");
    step("Choose one", "pick");
    step("Read {pick}");
    expect(printNotation(d, id).text).toBe("List the {chapters}\nChoose one → {pick}\nRead {pick}");
  });

  it("prints what the routine takes as a first Takes line, so a library routine reads with no problems and keeps its input", () => {
    const lib = library().data;
    const p = printNotation(lib, "way-question");
    expect(p.text.split("\n")[0]).toBe("Takes {aim}");
    const read = readNotation(p.text);
    expect(read.problems).toEqual([]);
    expect(read.takes).toEqual(["aim"]);
    // Saved from Lines, the routine still takes its aim (it was set to take nothing before).
    const { apply } = world();
    const w = writeNotation(lib, "way-question", read, apply);
    expect(w.ok).toBe(true);
    expect(readRoutine(w.data, "way-question").sig.takes).toEqual(["aim"]);
    expect(printNotation(lib, "way-guess").text.split("\n")[0]).toBe("Takes {question}");
  });

  it("names what the lines can't say yet", () => {
    const { data, id, apply } = world();
    const d = apply(data, id, { kind: "addWait", wait: "the reply" }).data;
    expect(printNotation(d, id).cannot).toEqual(["a wait"]);
  });

  it("leaves a choice between options to Steps", () => {
    const { data, id, apply } = world();
    let d = apply(data, id, { kind: "addStep", text: "Choose how" }).data;
    const item = readRoutine(d, id).items[0].id;
    d = { ...d, routines: { ...d.routines, [id]: { ...d.routines[id], items: d.routines[id].items.map((i) => (i.id === item ? { ...i, expects: "decide", options: ["A", "B"] } : i)) } } };
    expect(printNotation(d, id).cannot).toEqual(["a choice between options"]);
  });

  it("reads every shipped routine it can print back as the same steps", () => {
    const lib = library().data;
    let checked = 0;
    for (const r of Object.values(lib.routines)) {
      if (!r.named || r.removedAt) continue;
      const p = printNotation(lib, r.id);
      if (p.cannot.length) continue;
      // (A line that runs another routine prints since Revision 120; its round trip is checked with the routines it
      // runs, under "a line handed words as they are". This checks steps and loops.)
      const hasCall = (seq) => readRoutine(lib, seq).items.some((i) => isRef(i) && (readRoutine(lib, i.ref)?.named || hasCall(i.ref)));
      if (hasCall(r.id)) continue;
      const read = readNotation(p.text);
      if (read.blocking) continue;
      const flat = (nodes) => nodes.flatMap((x) => (x.kind === "each" ? [`each ${x.item} in ${x.list}`, ...flat(x.children)] : [[x.words, x.gives ?? null]]));
      const want = (seq) => shape(lib, seq).flatMap(([a, b]) => (Array.isArray(b) ? [a, ...b.flatMap((x) => (Array.isArray(x[1]) ? [x[0], ...x[1]] : [x]))] : [[a, b]]));
      expect(flat(read.tree), r.words).toEqual(want(r.id));
      checked++;
    }
    expect(checked).toBeGreaterThan(5);
  });
});

// Revision 118: "To …:" blocks written in a kept routine's own lines (Revision 107, until now Focus's Break down only).
describe("a routine written inside a routine's lines", () => {
  const TESTS = ["To test a {feature}:", "  Open {feature}", "  Note the {result}", "List the {tests}", "For every test:", "  Test the {test}"].join("\n");
  const write = (data, id, apply, text) => {
    const read = readNotation(text, { inline: true });
    const local = writeLocal(data, id, read.tree, apply);
    expect(local.ok).toBe(true);
    return writeNotation(local.data, id, { ...read, tree: local.tree }, apply);
  };
  const locals = (data, id) => Object.values(data.routines).filter((r) => r.ownedBy === id && r.local === true);

  it("is kept inside the routine, run by its words, and printed back as its block", () => {
    const { data, id, apply } = world();
    const w = write(data, id, apply, TESTS);
    expect(w.ok).toBe(true);
    const [inner] = locals(w.data, id);
    expect(inner.words).toBe("Test a feature");
    expect(readRoutine(w.data, inner.id).sig).toEqual({ takes: ["feature"], gives: ["result"] });
    const loop = readRoutine(w.data, readRoutine(w.data, id).items[1].ref);
    const call = loop.items[0];
    expect(call.ref).toBe(inner.id);
    expect(call.with).toEqual([{ input: "feature", name: "test" }]);
    expect(printNotation(w.data, id, w.said).text).toBe(TESTS);
    // Printed without the typed sentences (changed elsewhere), it is still said from the routine's words.
    expect(printNotation(w.data, id).text).toBe(TESTS.replace("Test the {test}", "Test a {test}"));
    expect(printNotation(w.data, id).cannot).toEqual([]);
  });

  it("written again, is written over, not made twice", () => {
    const { data, id, apply } = world();
    const first = write(data, id, apply, TESTS);
    const [inner] = locals(first.data, id);
    const again = write(first.data, id, apply, TESTS.replace("  Note the {result}", "  Note the {result}\n  Close {feature}"));
    expect(again.ok).toBe(true);
    expect(locals(again.data, id).map((r) => r.id)).toEqual([inner.id]);
    expect(readRoutine(again.data, inner.id).items.map((i) => i.text)).toEqual(["Open {feature}", "Note the result", "Close {feature}"]);
  });

  // Revision 120 (Miguel): a block is the shared definition of its words; other routines' lines can run it.
  it("is not among what its own routine's lines run by name, and is among what other routines' lines can run", () => {
    const { data, id, apply } = world();
    const w = write(data, id, apply, TESTS);
    expect(keptForLines(w.data, id).map((r) => r.words)).toEqual([]);
    expect(keptForLines(w.data).map((r) => r.words)).toEqual(["Read a book", "Test a feature"]);
    expect(keptForLines(w.data).find((r) => r.words === "Test a feature")).toMatchObject({ takes: ["feature"], gives: ["result"] });
  });
});

// Revision 120, slice 1b: a line whose verb a routine does is linked by a choice, written with what it hands in quotes.
describe("a line handed words as they are, in quotes", () => {
  const routines = [{ id: "r1", words: "Skim a text", takes: ["text"], gives: [] }, { id: "r2", words: "Skim notes", takes: [], gives: [] }];

  it("runs the routine whose words it says, handed the quoted words", () => {
    const r = readNotation('Skim "the chapter"', { routines });
    expect(r.blocking).toBe(false);
    expect(r.tree[0]).toMatchObject({ kind: "call", routine: "r1", with: [{ input: "text", typed: "the chapter" }] });
    expect(r.lines[0].kind).toBe("call");
    // Curly quotes too.
    expect(readNotation("Skim “the chapter”", { routines }).tree[0]).toMatchObject({ kind: "call", with: [{ input: "text", typed: "the chapter" }] });
  });

  it("in Routines (linkMarked), only a line with a quote or a value runs a kept routine; a plain line stays a step", () => {
    const opts = { routines, linkMarked: true };
    expect(readNotation("Skim notes", opts).tree[0]).toMatchObject({ kind: "step" });
    expect(readNotation('Skim "the chapter"', opts).tree[0]).toMatchObject({ kind: "call", routine: "r1" });
    expect(readNotation("Pick the {chapter}\nSkim the {chapter}", opts).tree[1]).toMatchObject({ kind: "call", routine: "r1", with: [{ input: "text", name: "chapter" }] });
  });

  it("is written as a call bound to the typed words, and printed back as typed", () => {
    const { data, id, apply } = world();
    let d = data;
    const skim = runVerb(d, { kind: "new", words: "Skim a text" }, { now: "2026-12-14T09:00:00.000Z", id: () => "skim" });
    d = apply(skim.data, "skim", { kind: "addStep", text: "Read the headings of {text}" }).data;
    d = apply(d, "skim", { kind: "signature", takes: ["text"], gives: [] }).data;
    const read = readNotation('Open it\nSkim "the chapter"', { routines: keptForLines(d, id), linkMarked: true });
    const w = writeNotation(d, id, read, apply);
    expect(w.ok).toBe(true);
    const call = readRoutine(w.data, id).items[1];
    expect(call).toMatchObject({ ref: "skim", with: [{ input: "text", typed: "the chapter" }] });
    expect(printNotation(w.data, id, w.said)).toEqual({ text: 'Open it\nSkim "the chapter"', cannot: [] });
    // Without the typed sentence, it is said from the routine's words with the quoted words in place.
    expect(printNotation(w.data, id).text).toBe('Open it\nSkim "the chapter"');
    // Read again as printed, it writes nothing new.
    const again = writeNotation(w.data, id, readNotation(printNotation(w.data, id).text, { routines: keptForLines(w.data, id), linkMarked: true }), apply);
    expect(again.data).toBe(w.data);
  });

  it("a call to another routine, handed a value, prints back as a line rather than handing the routine to Steps", () => {
    const { data, id, apply } = world();
    const skim = runVerb(data, { kind: "new", words: "Skim a text" }, { now: "2026-12-14T09:00:00.000Z", id: () => "skim" });
    let d = apply(skim.data, "skim", { kind: "addStep", text: "Read {text}" }).data;
    d = apply(d, "skim", { kind: "signature", takes: ["text"], gives: [] }).data;
    const read = readNotation("Pick a {chapter}\nSkim the {chapter}", { routines: keptForLines(d, id), linkMarked: true });
    const w = writeNotation(d, id, read, apply);
    expect(printNotation(w.data, id)).toEqual({ text: "Pick a {chapter}\nSkim a {chapter}", cannot: [] });
  });
});

describe("a line linked to a routine that does its verb", () => {
  it("is the routine's words, handed what followed the verb: typed words quoted, a value braced", () => {
    const doer = { words: "Skim a text", takes: ["text"] };
    expect(linkedLine("Skim the chapter", doer)).toBe('Skim "the chapter"');
    expect(linkedLine("Skim the {chapter}", doer)).toBe("Skim {chapter}");
    expect(linkedLine("skimming the chapter", { words: "Skim a text quickly", takes: ["text"] })).toBe('Skim "the chapter" quickly');
  });
  it("is the routine's words alone when it takes nothing, or nothing follows the verb", () => {
    expect(linkedLine("Skim the chapter", { words: "Skim notes", takes: [] })).toBe("Skim notes");
    expect(linkedLine("Skim", { words: "Skim a text", takes: ["text"] })).toBe("Skim a {text}");
  });
});

// Threads (Revision 121): "In any order:" with a line per thread under it — each a part of an In any order block,
// taken up in any order and joined before the line after the block.
describe("an In any order block written as lines", () => {
  const ISSUES = "Gather the {issues}\nIn any order:\n  Fix the login loop → {fix}\n  Fix the export crash → {fix}\n  Reword the billing page\nShip the {fixes}";

  it("reads the lines under it as its threads, and what they write is collected after it", () => {
    const read = readNotation(ISSUES);
    expect(read.problems).toEqual([]);
    expect(read.tree[1]).toMatchObject({ kind: "any", children: [{ kind: "step", words: "Fix the login loop", gives: "fix" }, { kind: "step", words: "Fix the export crash", gives: "fix" }, { kind: "step", words: "Reword the billing page" }] });
    expect(read.lines.map((l) => l.kind)).toEqual(["step", "any", "step", "step", "step", "step"]);
    // ("the {fixes}" after the block reads what its threads wrote under {fix}.)
    expect(read.lines[5].notes).toEqual([expect.objectContaining({ name: "fixes", kind: "used" })]);
  });

  it("a thread is one line: anything under a thread, or a block inside, is a problem that blocks it", () => {
    expect(readNotation("In any order:\n  Fix it\n    Reproduce").problems).toEqual([expect.objectContaining({ blocking: true })]);
    expect(readNotation("Gather the {issues}\nIn any order:\n  For every issue:\n    Fix it").blocking).toBe(true);
    expect(readNotation("In any order:").problems).toEqual([expect.objectContaining({ text: expect.stringMatching(/Nothing is written under/) })]);
  });

  it("writes an In any order block whose parts are the lines, and prints it back", () => {
    const { data, id, apply } = world();
    const w = writeNotation(data, id, readNotation(ISSUES), apply);
    expect(w.ok).toBe(true);
    const row = readRoutine(w.data, id).items[1];
    const block = readRoutine(w.data, row.ref);
    expect(block).toMatchObject({ any: true, named: false });
    expect(block.items.map((i) => [i.text, outOf(i) ?? null])).toEqual([["Fix the login loop", "fix"], ["Fix the export crash", "fix"], ["Reword the billing page", null]]);
    expect(printNotation(w.data, id, w.said)).toEqual({ text: ISSUES, cannot: [] });
    // Written again with a thread more: the block and its threads are kept, one added.
    const again = writeNotation(w.data, id, readNotation(ISSUES.replace("  Reword the billing page", "  Reword the billing page\n  Fix the help link")), apply);
    expect(readRoutine(again.data, id).items[1].id).toBe(row.id);
    expect(readRoutine(again.data, row.ref).items.map((i) => i.text)).toEqual(["Fix the login loop", "Fix the export crash", "Reword the billing page", "Fix the help link"]);
  });

  it("an In any order block made in Steps prints as lines; one whose part is broken down still cannot", () => {
    const { data, id, apply } = world();
    let d = apply(data, id, { kind: "addAny", parts: ["Email Ann", "Email Bo"] }).data;
    expect(printNotation(d, id)).toEqual({ text: "In any order:\n  Email Ann\n  Email Bo", cannot: [] });
    const block = readRoutine(d, id).items[0].ref;
    d = apply(d, block, { kind: "breakDown", item: readRoutine(d, block).items[0].id, steps: ["Write it", "Send it"] }).data;
    expect(printNotation(d, id).cannot).toEqual(["an In any order block"]);
  });
});
