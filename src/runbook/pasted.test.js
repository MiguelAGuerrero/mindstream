// Steps pasted from somewhere else (an agent's answer, a note) read as a routine's lines.
import { describe, expect, it } from "vitest";
import { AGENT_FORMAT, AGENT_EXAMPLE, appendLines, cleanPaste, fromPasted } from "./pasted";
import { readNotation } from "./notation";

describe("fromPasted", () => {
  it("takes the steps of a numbered list, without numbers, bold or the agent's talk around it", () => {
    const text = [
      "Sure! Here's a simple routine you can use:",
      "",
      "# Morning reset",
      "",
      "1. **Clear** the desk",
      "2. Review `{today's calendar}`",
      "3. Pick the {top task}",
      "",
      "Let me know if you want changes.",
    ].join("\n");
    expect(fromPasted(text)).toEqual({ name: "Morning reset", lines: "Clear the desk\nReview {today's calendar}\nPick the {top task}" });
  });

  it("reads bullets, checkboxes, lettered items and 'Step 2:' labels as plain steps", () => {
    const text = "- [ ] Open the inbox\n* Step 2: Archive what is done\n+ Reply to {urgent mail}\n• Close it\na) Breathe";
    expect(fromPasted(text).lines).toBe("Open the inbox\nArchive what is done\nReply to {urgent mail}\nClose it\nBreathe");
  });

  it("keeps a For every loop and its indented steps, as two spaces a level", () => {
    const text = ["1. Pick a {book}", "2. Break {book} into {chunks}", "3. For every chunk:", "   - Read the {chunk} and write its {main idea}", "4. Join the {main ideas} into {notes}"].join("\n");
    const { lines } = fromPasted(text);
    expect(lines).toBe("Pick a {book}\nBreak {book} into {chunks}\nFor every chunk:\n  Read the {chunk} and write its {main idea}\nJoin the {main ideas} into {notes}");
    expect(readNotation(lines).problems).toEqual([]);
  });

  it("keeps Takes, Gives and a 'To …:' block, bulleted or not", () => {
    const text = ["Takes {topic}", "", "To check a {source}:", "  - Find who wrote the {source}", "  - Note its {date}", "", "- List three {sources} about {topic}", "- For every source:", "    - Check the {source}", "Gives {sources}"].join("\n");
    const { lines } = fromPasted(text);
    expect(lines).toBe(["Takes {topic}", "To check a {source}:", "  Find who wrote the {source}", "  Note its {date}", "List three {sources} about {topic}", "For every source:", "  Check the {source}", "Gives {sources}"].join("\n"));
  });

  it("brings smaller steps under a plain step to its level (only a loop or a 'To' line has lines under it)", () => {
    const text = "1. Prepare\n   - Fill the kettle\n   - Grind the beans\n2. Brew";
    expect(fromPasted(text).lines).toBe("Prepare\nFill the kettle\nGrind the beans\nBrew");
  });

  it("drops section headings and code fences between the steps", () => {
    const text = "```\n## Before\n- Stretch\n## After\n- Rest\n```";
    expect(fromPasted(text)).toEqual({ name: "", lines: "Stretch\nRest" });
  });

  it("takes plain lines as steps when there is no list, dropping an introduction that ends in a colon", () => {
    expect(fromPasted("Here is the routine:\n\nWake up\nDrink {water}\n").lines).toBe("Wake up\nDrink {water}");
    expect(fromPasted("Wake up\nDrink water").lines).toBe("Wake up\nDrink water");
  });

  it("takes a name from 'Routine: …' or a bold line alone before the steps", () => {
    expect(fromPasted("Routine: Weekly review\n1. Open the calendar").name).toBe("Weekly review");
    expect(fromPasted("**Weekly review**\n\n1. Open the calendar").name).toBe("Weekly review");
    expect(fromPasted("# Routine: Weekly review:\n- a").name).toBe("Weekly review");
    // Without a list, only the first line can be the name: a bold step later is a step.
    expect(fromPasted("Wake up\n**Stretch**")).toEqual({ name: "", lines: "Wake up\nStretch" });
  });

  it("answers nothing for nothing, and leaves lines already written in Mindstream's way as they are", () => {
    expect(fromPasted("   \n")).toEqual({ name: "", lines: "" });
    const own = "Pick a {book}\nFor every chunk:\n  Read the {chunk}";
    expect(fromPasted(own).lines).toBe(own);
  });

  it("reads Windows line ends and tabs", () => {
    expect(fromPasted("1. For every item:\r\n\t- Check the {item}\r\n").lines).toBe("For every item:\n  Check the {item}");
  });
});

describe("cleanPaste (pasting into the lines editor)", () => {
  it("cleans a list pasted in, and leaves a single plain line as typed", () => {
    expect(cleanPaste("1. Wash\n2. Dry")).toBe("Wash\nDry");
    expect(cleanPaste("just some words")).toBe("just some words");
    expect(cleanPaste("Here's one: done")).toBe("Here's one: done");
    // Lines copied inside the editor and pasted back keep their indent.
    expect(cleanPaste("  Read the {chunk}\n  Write its {main idea}")).toBe("  Read the {chunk}\n  Write its {main idea}");
  });

  it("keeps the line breaks before and after what is pasted, so it lands on its own line", () => {
    expect(cleanPaste("\n2. **File** it\n")).toBe("\nFile it\n");
  });

  it("keeps a pasted heading as nothing (the routine already has a name)", () => {
    expect(cleanPaste("# Morning\n- Wake")).toBe("Wake");
  });
});

describe("the format handed to an agent", () => {
  it("has an example that reads as Mindstream's lines with no problems", () => {
    expect(AGENT_FORMAT).toContain(AGENT_EXAMPLE);
    const { name, lines } = fromPasted(AGENT_EXAMPLE);
    expect(name).not.toBe("");
    const read = readNotation(lines, { inline: true });
    expect(read.problems).toEqual([]);
    expect(read.lines.length).toBeGreaterThan(4);
  });
});

describe("appendLines (Add steps)", () => {
  it("puts the pasted lines after the last line written, with no blank line between", () => {
    expect(appendLines("Wake\n\n", "Wash\nDry")).toBe("Wake\nWash\nDry");
    expect(appendLines("", "Wash")).toBe("Wash");
    expect(appendLines("Wake", "")).toBe("Wake");
  });
});
