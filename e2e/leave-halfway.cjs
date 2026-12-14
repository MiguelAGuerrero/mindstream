#!/usr/bin/env node
// Leave-halfway smoke test (CLAUDE.md, roadmap Revision 42).
//
// The rule: anything a person can start can be ended by tap on a phone, and
// nothing stays listed as unfinished with no way to end it. Each flow below
// starts something, walks away from it, and then checks Home's "Pick up".
// It drives the real app at phone size with touch; no test doubles.
//
//   npm run test:e2e            starts its own dev server
//   E2E_URL=http://… npm run test:e2e   uses a server that is already running
//   E2E_ONLY=<regex> npm run test:e2e    runs only the flows whose names match
//   E2E_DEBUG=1 npm run test:e2e         echoes the page's console
//
// (A server left on the port by another checkout is used as it is: its code, not this one's. Pass E2E_URL to be sure.)
//
// When you add something a person can start, add its flow here.

const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

const PORT = 5187;
const BASE = process.env.E2E_URL || `http://localhost:${PORT}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };
const END_CONTROLS = '[aria-label="End run"], [aria-label="Set aside"], [aria-label="Stop waiting"]';

function check(condition, message) {
  if (!condition) throw new Error(message);
}

// Taps by coordinates: a locator click scrolls clipped containers and breaks
// the page view, and a tap is what a phone does anyway.
async function tap(page, locator, { at = "center" } = {}) {
  await locator.first().waitFor({ state: "visible", timeout: 8000 });
  let box = await locator.first().boundingBox();
  check(box, `nothing to tap: ${locator}`);
  // Still moving (a page coming in while the last one fades out above it): wait until it stands still, as a person
  // does, so the tap lands where the control is and not where it was.
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(100);
    const now = await locator.first().boundingBox();
    if (!now) break;
    const still = Math.abs(now.x - box.x) < 1 && Math.abs(now.y - box.y) < 1;
    box = now;
    if (still) break;
  }
  // Below the fold: scroll to it first, as a person would.
  const { height } = page.viewportSize();
  if (box.y < 0 || box.y + box.height > height) {
    await locator.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    box = await locator.first().boundingBox();
  }
  {
    // At the edge it can sit under a sticky bar; a person scrolls it into the open.
    const covered = await locator.first().evaluate((e) => {
      const r = e.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !hit || !(e === hit || e.contains(hit) || hit.contains(e));
    });
    if (covered) {
      await locator.first().evaluate((e) => e.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(250);
      box = await locator.first().boundingBox();
    }
  }
  const x = at === "start" ? box.x + Math.min(40, box.width / 2) : box.x + box.width / 2;
  const y = at === "start" ? box.y + Math.min(10, box.height / 2) : box.y + box.height / 2;
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(450);
}

/** Break down's lines editor (its own view, Revision 114). */
const smallerSteps = (page) => page.getByRole("dialog", { name: "Break down" }).getByLabel("The smaller steps");

// A routine thread (Revision 116): the step's rarer actions are under ⋯ on its action line. Returns the item's box.
async function stepMenu(page, name) {
  await tap(page, page.locator(".pipe").getByRole("button", { name: "More for this step" }));
  const item = page.locator(".v-overlay--active .v-list-item", { hasText: name }).first();
  await item.waitFor({ state: "visible", timeout: 8000 });
  const box = await item.boundingBox();
  await tap(page, item);
  return box;
}
async function stepMenuItems(page) {
  await tap(page, page.locator(".pipe").getByRole("button", { name: "More for this step" }));
  const list = page.locator(".v-overlay--active .v-list");
  await list.waitFor({ state: "visible", timeout: 8000 });
  const items = (await list.locator(".v-list-item-title").allInnerTexts()).map((t) => t.trim());
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  return items;
}
const stepTotal = async (pipe) => Number(((await pipe.locator(".pipe__count").innerText()).match(/of (\d+)/) ?? [])[1] ?? 0);

async function goHome(page) {
  await page.goto(`${BASE}/`);
  await page.locator(".v-card").first().waitFor({ state: "visible", timeout: 8000 });
  await page.waitForTimeout(600);
}

const pickUpRows = (page) => page.locator(".home-loops__list").first().locator("li");
async function pickUp(page) {
  const section = page.locator('section[aria-label="Pick up"]');
  if (!(await section.count())) return [];
  return section.locator(".home-loops__next").allInnerTexts();
}

/** Every Pick up row must be endable: from the row, or at the place it opens. */
async function assertEveryRowCanBeEnded(page) {
  await goHome(page);
  const section = page.locator('section[aria-label="Pick up"]');
  const count = (await section.count()) ? await section.locator("li").count() : 0;
  for (let i = 0; i < count; i++) {
    await goHome(page);
    const row = section.locator("li").nth(i);
    const text = (await row.innerText()).replace(/\s+/g, " ").trim();
    if (await row.locator("button.v-btn").count()) continue; // ends from the row
    await tap(page, row.locator(".home-loops__row"));
    await page.waitForTimeout(900);
    check(await page.locator(END_CONTROLS).count(), `Pick up row "${text}" cannot be ended: no control on the row, none where it opens`);
  }
}

/** A pad with one paragraph, in Reflect, with a thread opened on that paragraph. */
async function padWithThread(page, { write = "A first thought." } = {}) {
  await page.goto(`${BASE}/thinkpad`);
  await tap(page, page.locator(".thinkpad-new-fab"));
  await page.locator(".thinkpad-new-dialog textarea").first().fill("Leave-halfway check");
  await tap(page, page.getByRole("button", { name: "Create" }));
  await tap(page, page.locator(".ProseMirror"));
  await page.keyboard.type("I have stalled at the same weight for a month.");
  await tap(page, page.getByTitle(/^Reflect/));
  await page.waitForTimeout(600);
  await tap(page, page.locator(".ProseMirror p"), { at: "start" });
  await tap(page, page.locator(".thinkpad-tag-btn--thread"));
  await page.locator(".drill-bar").waitFor({ state: "visible", timeout: 8000 });
  if (write) {
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type(write);
    await page.waitForTimeout(500);
  }
}

/** A pad with several paragraphs, in Reflect. */
async function padInReflect(page, paragraphs) {
  await page.goto(`${BASE}/thinkpad`);
  await tap(page, page.locator(".thinkpad-new-fab"));
  await page.locator(".thinkpad-new-dialog textarea").first().fill("Leave-halfway check");
  await tap(page, page.getByRole("button", { name: "Create" }));
  await tap(page, page.locator(".ProseMirror"));
  for (const [i, p] of paragraphs.entries()) {
    if (i) await page.keyboard.press("Enter");
    await page.keyboard.type(p);
  }
  await tap(page, page.getByTitle(/^Reflect/));
  await page.waitForTimeout(600);
}

/** A long press by touch, as a finger holds still on a card. */
async function longPress(page, locator, ms = 750) {
  await locator.first().waitFor({ state: "visible", timeout: 8000 });
  const box = await locator.first().boundingBox();
  check(box, `nothing to press: ${locator}`);
  const point = { x: box.x + box.width / 2, y: box.y + Math.min(40, box.height / 2) };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  await page.waitForTimeout(ms);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(450);
}

/** A pad's card on ThinkPad's document list, by its title. */
const padTile = (page, title) => page.locator(".thinkpad-doc-tile", { hasText: title });
const menuItem = (page, name) => page.locator(".v-overlay--active .v-list-item", { hasText: name });
/** Revision 122: a move of Focus's run card, behind its ⋯. */
async function cardMove(page, name) {
  await tap(page, page.locator(".srun-note").getByRole("button", { name: "More for this step" }));
  await tap(page, menuItem(page, name));
}

const FLOWS = {
  // Revision 109: a run's document. The step is written at its place in the document (no input boxes): Enter goes on,
  // Backspace in an empty answer goes back, the view and what was typed survive a reload, and at the last step Next
  // opens the review, where Keep writing backs out and Confirm ends the run.
  // Revision 111: write straight through is a switch, off by default, turned on from the step's ⋯ and kept.
  "a run written as a document: Enter goes on, Backspace goes back, a reload keeps it, and the review ends it": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Read a book");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill(["Pick a {book}", "List its {chapters}", "Say what it changed: {takeaway}"].join("\n"));
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.waitForURL(/\/focus/, { timeout: 8000 });

    await tap(page, page.getByRole("button", { name: "Document", exact: true }));
    const doc = page.locator('[aria-label="Document"]');
    await doc.waitFor({ state: "visible", timeout: 8000 });
    const write = (name) => doc.getByLabel(name, { exact: true });
    check(await write("book").evaluate((el) => el.tagName === "TEXTAREA" && getComputedStyle(el).borderTopStyle === "none"), "the answer is not written as plain text");
    await tap(page, write("book"));
    await page.keyboard.type("Thinking in Systems");
    // Write straight through is off by default: Enter is a new line, and the step stays.
    await page.keyboard.press("Enter");
    check(!(await write("chapters").count()) && (await write("book").inputValue()).includes("\n"), "with write straight through off, Enter went on");
    await page.keyboard.press("Backspace");
    // Turned on from the step's ⋯; then Enter goes on.
    await tap(page, doc.getByRole("button", { name: "More for this step" }));
    await tap(page, menuItem(page, "Write straight through"));
    await tap(page, write("book"));
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await write("chapters").waitFor({ state: "visible", timeout: 8000 });
    check(/Thinking in Systems/.test(await doc.innerText()), "the answer did not stay in the document");
    // A list: Enter starts the next item; an empty line ends it.
    await page.keyboard.type("The Basics");
    await page.keyboard.press("Enter");
    await page.keyboard.type("The Systems Zoo");
    check(/list of 2/.test(await doc.innerText()), "the list is not read as a list of 2");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await write("takeaway").waitFor({ state: "visible", timeout: 8000 });
    // Backspace in the empty answer goes back, keeping what was written.
    await page.keyboard.press("Backspace");
    await write("chapters").waitFor({ state: "visible", timeout: 8000 });
    check((await write("chapters").inputValue()).includes("The Systems Zoo"), "going back lost the list");
    await tap(page, page.getByRole("button", { name: "Next", exact: true }));
    await write("takeaway").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, write("takeaway"));
    await page.keyboard.type("Look for the loop first");
    await page.waitForTimeout(300);

    // Walked away from and reloaded: the run is on Home with its ending; the document and what was typed are kept.
    await goHome(page);
    check((await pickUpRows(page).allInnerTexts()).some((t) => /Read a book/.test(t)), "the run is not on Home");
    await page.goto(`${BASE}/focus`);
    await page.reload();
    await write("takeaway").waitFor({ state: "visible", timeout: 8000 });
    check((await write("takeaway").inputValue()) === "Look for the loop first", "what was typed was lost across a reload");
    // The switch is kept on this device, and shown in Focus's settings.
    await tap(page, page.getByRole("button", { name: "Focus settings" }));
    check(await page.getByRole("switch", { name: "Write straight through" }).or(page.getByLabel("Write straight through")).first().isChecked(), "the switch was not kept across a reload");
    await tap(page, page.getByRole("button", { name: "Close" }));

    // The review: Keep writing backs out of it; Confirm ends the run.
    await tap(page, page.getByRole("button", { name: "Review", exact: true }));
    const review = page.locator('[aria-label="Review"]');
    await review.waitFor({ state: "visible", timeout: 8000 });
    check(/Look for the loop first/.test(await doc.innerText()), "the review does not show every answer");
    await tap(page, page.getByRole("button", { name: "Keep writing" }));
    await write("takeaway").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Review", exact: true }));
    await tap(page, page.getByRole("button", { name: "Confirm and end" }));
    await page.waitForTimeout(400);
    check(!(await doc.count()), "Confirm did not end the run");
    await goHome(page);
    check(!(await pickUpRows(page).allInnerTexts()).some((t) => /Read a book/.test(t)), "the ended run is still on Home");

    // Steps keeps the card.
    await assertEveryRowCanBeEnded(page);
  },

  "a step broken down from the document: its own view with nothing else of the app, Cancel and walking away leave it, Start goes in": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Read a chapter");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill(["Pick a {chapter}", "Take notes on it"].join("\n"));
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.waitForURL(/\/focus/, { timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Document", exact: true }));
    const doc = page.locator('[aria-label="Document"]');
    await doc.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, doc.getByLabel("chapter", { exact: true }));
    await page.keyboard.type("Feedback loops");
    await tap(page, page.getByRole("button", { name: "Next", exact: true }));
    await doc.getByText("Take notes on it").first().waitFor({ state: "visible", timeout: 8000 });

    const breakDown = async () => {
      await tap(page, doc.getByRole("button", { name: "More for this step" }));
      await tap(page, menuItem(page, "Break down"));
    };
    const view = page.getByRole("dialog", { name: "Break down" });
    const lines = view.getByLabel("The smaller steps");
    // Its own view: the step's words and the editor, and nothing else of the app to be seen or tapped.
    await breakDown();
    await lines.waitFor({ state: "visible", timeout: 8000 });
    await page.waitForTimeout(300);
    const alone = await page.evaluate(() => {
      const v = document.querySelector(".break-down");
      const r = v.getBoundingClientRect();
      const pts = [[20, 15], [195, 15], [370, 15], [20, 420], [370, 420], [195, 830]];
      return { covers: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, inside: pts.every(([x, y]) => v.contains(document.elementFromPoint(x, y))) };
    });
    check(alone.covers && alone.inside, `Break down is not alone on the screen (${JSON.stringify(alone)})`);
    check((await view.innerText()).includes("Take notes on it"), "the step's words are not shown in Break down");
    check(!/Feedback loops|Steps|Document/.test(await view.innerText()), "Break down shows more than the step");
    // Cancel leaves the step as it was.
    await tap(page, view.getByRole("button", { name: "Cancel", exact: true }));
    check(!(await view.count()) && /Take notes on it/.test(await doc.innerText()), "Cancel did not leave the step as it was");
    check(!/breaking/.test(page.url()), `Cancel left Break down in the address (${page.url()})`);
    // The phone's Back closes it too, leaving the step as it was and the run where it stood (Revision 115).
    await breakDown();
    await lines.waitFor({ state: "visible", timeout: 8000 });
    await lines.fill("Typed, then Back");
    await page.goBack();
    await view.waitFor({ state: "detached", timeout: 8000 });
    check(/\/focus/.test(page.url()) && !/breaking/.test(page.url()), `Back did not stay on the run (${page.url()})`);
    check(/Take notes on it/.test(await doc.innerText()), "Back did not leave the step as it was");

    // Walked away from: the step is as it was, and the run is on Home with its ending.
    await breakDown();
    await lines.waitFor({ state: "visible", timeout: 8000 });
    await lines.fill("Half a thought");
    await goHome(page);
    check((await pickUpRows(page).allInnerTexts()).some((t) => /Read a chapter/.test(t)), "the run is not on Home");
    await page.goto(`${BASE}/focus`);
    await doc.getByText("Take notes on it").first().waitFor({ state: "visible", timeout: 8000 });
    check(!(await view.count()), "Break down was still open after walking away");

    // Written: a value the run has ({chapter}) is not a problem; Start goes into the first smaller step.
    await breakDown();
    await lines.waitFor({ state: "visible", timeout: 8000 });
    await lines.fill(["Find the main {claim} of the {chapter}", "Say why it holds"].join("\n"));
    await page.waitForTimeout(300);
    check(!(await view.locator(".break-down__problems li").count()), "a value the run has was flagged in Break down");
    // The editor is most of the screen, and the buttons stay put as lines and problems come and go.
    const edBox = await view.locator(".break-down__lines").boundingBox();
    check(edBox && edBox.height >= 844 * 0.5 && edBox.y + edBox.height <= 844, `the editor is not the screen's height (${JSON.stringify(edBox)})`);
    const startButton = view.getByRole("button", { name: "Start the first smaller step" });
    const sb = await startButton.boundingBox();
    check(sb.y + sb.height <= 844 - 4, `Start is not wholly on the screen (${JSON.stringify(sb)})`);
    await shot(page, "run-document-break-down");
    await lines.fill(["Find the main {claim} of the {chapter}", "Say why it holds", "Ask what {nothing} says", "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m"].join("\n"));
    await page.waitForTimeout(300);
    check(Math.abs((await startButton.boundingBox()).y - sb.y) < 1, "Start moved as lines and problems were written");
    await lines.fill(["Find the main {claim} of the {chapter}", "Say why it holds"].join("\n"));
    await page.waitForTimeout(300);
    await tap(page, startButton);
    await doc.getByLabel("claim", { exact: true }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await view.count()), "Break down stayed open after Start");
    check(!/breaking/.test(page.url()), `Start left Break down in the address (${page.url()})`);
    check(/Feedback loops/.test(await doc.innerText()), "the document lost what was written before");

    await assertEveryRowCanBeEnded(page);
  },

  // Revision 100: a routine written as sentences. Typed lines are kept in the draft through leaving (its row on Home
  // ends it by Cancel), Save makes the steps (a value written where it first appears, a loop found by its plural), and
  // it runs; an edit backed out of by Cancel leaves the saved lines as they were.
  "a routine written as lines: kept when left halfway, ended from Home, saved as steps that run, and an edit cancelled leaves it as it was": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Read a book");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    // The box is a text editor (CodeMirror): its lines are read as typed.
    const typed = () => box.locator(".cm-line").evaluateAll((ls) => ls.map((l) => l.textContent).join("\n"));
    await box.fill(["Pick a {book}", "Break {book} into {chunks}", "For every chunk:", "Write its {main idea}", "Join the {main ideas} into {notes}"].join("\n"));
    // The fourth line indented by the bar, after a tap on it.
    await tap(page, box.locator(".cm-line", { hasText: "Write its" }));
    await tap(page, page.getByRole("button", { name: "Indent" }));
    check((await typed()).includes("\n  Write its {main idea}"), "Indent did not indent the line the cursor is on");
    // Enter keeps the indent under the loop; the names are coloured in the box as they are read.
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Write one {question}");
    check((await typed()).includes("\n  Write its {main idea}\n  Write one {question}\n"), "Enter did not keep the line's indent");
    check((await box.locator(".cm-ms-declared").allInnerTexts()).join("|") === "{book}|{chunks}|{main idea}|{question}|{notes}", "the box does not colour the values written");
    const read = page.locator(".nl-lines");
    check((await read.locator(".nl-words .nl-declared").allInnerTexts()).join("|") === "book|chunks|main idea|question|notes", "the values written are not marked where they first appear");
    check(!(await page.locator(".nl-problem-line").count()), "the lines show a problem");
    await page.waitForTimeout(400);

    // Walked away from: the draft is on Home with its own ending; coming back, the lines are as typed.
    await goHome(page);
    check((await pickUpRows(page).allInnerTexts()).some((t) => /Read a book/.test(t) && /Editing/.test(t)), "the routine being written is not on Home");
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByText("Read a book").first());
    await box.waitFor({ state: "visible", timeout: 8000 });
    check((await typed()).includes("  Write its {main idea}"), "the typed lines were lost on leaving");

    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);
    check(!(await box.count()), "Save did not end the edit");
    check((await read.locator(".nl-words").first().innerText()).trim() === "Pick a book", "the saved routine does not read as its first line");
    check((await read.locator(".nl-line--in").count()) === 2, "the loop's lines are not shown under it");
    await assertEveryRowCanBeEnded(page);

    // An edit backed out of.
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByText("Read a book").first());
    await tap(page, page.getByRole("button", { name: "Edit" }));
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill("Something else entirely");
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    await page.waitForTimeout(300);
    check((await read.locator(".nl-words").first().innerText()).trim() === "Pick a book", "Cancel did not leave the saved lines as they were");

    // It runs.
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.waitForURL(/\/focus/, { timeout: 8000 });
    check(await page.getByText("Pick a book").first().isVisible(), "the run is not on the first line");
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 118: a routine written inside a kept routine's own lines ("To test a {feature}:", Revision 107), saved,
  // printed back as its block, and run by its words; left halfway it is a draft ended from Home as any.
  "a routine pasted from an agent's answer: Cancel makes nothing, Make routine opens it in Edit, kept when left, steps pasted in, saved": async (page) => {
    const answer = ["Sure! Here is a routine:", "", "# Read a book", "", "1. Pick a {book}", "2. Break {book} into {chunks}", "3. **For every chunk:**", "   - Read the {chunk} and write its {main idea}", "4. Join the {main ideas} into {notes}", "", "Let me know if you want changes."].join("\n");
    const dialog = page.locator(".v-dialog");
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "Paste", exact: true }));
    await dialog.getByLabel("Paste here").waitFor({ state: "visible", timeout: 8000 });
    // The format for an agent: copied, or shown to copy by hand where the clipboard is refused.
    await tap(page, dialog.getByRole("button", { name: "Copy format for an agent" }));
    await page.waitForTimeout(300);
    check((await dialog.getByRole("status").count()) || (await dialog.getByLabel("Format for an agent (select and copy)").count()), "Copy format said nothing and showed nothing");
    await dialog.getByLabel("Paste here").fill(answer);
    check((await dialog.getByLabel("What is it called?").inputValue()) === "Read a book", "the name was not taken from the heading");
    await shot(page, "routine-paste-dialog");
    check((await dialog.getByRole("list", { name: "As read" }).locator("li").count()) === 5, `not read as five lines: ${await dialog.getByRole("list", { name: "As read" }).innerText()}`);

    // Backed out of: nothing made.
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await page.waitForTimeout(300);
    check(!(await dialog.getByLabel("Paste here").count()), "Cancel did not close Paste");
    check(!(await page.getByText("Read a book").count()), "Cancel made a routine");

    // Made: open in Edit with the lines, read with no problem.
    await tap(page, page.getByRole("button", { name: "Paste", exact: true }));
    await dialog.getByLabel("Paste here").fill(answer);
    await tap(page, dialog.getByRole("button", { name: "Make routine" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    const typed = () => box.locator(".cm-line").evaluateAll((ls) => ls.map((l) => l.textContent).join("\n"));
    check((await typed()).startsWith("Pick a {book}\nBreak {book} into {chunks}\nFor every chunk:\n  Read the {chunk}"), `the pasted lines are not in the editor: ${JSON.stringify(await typed())}`);
    check(!(await page.locator(".nl-problem-line").count()), `the pasted lines show a problem: ${await page.locator(".nl-problem-line").allInnerTexts()}`);
    await shot(page, "routine-pasted");

    // Walked away from: a draft on Home with its own ending; coming back, the lines are there.
    await goHome(page);
    check((await pickUpRows(page).allInnerTexts()).some((t) => /Read a book/.test(t) && /Editing/.test(t)), "the pasted routine is not on Home");
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByText("Read a book").first());
    await box.waitFor({ state: "visible", timeout: 8000 });

    // Paste steps: Cancel adds nothing; Add steps puts them at the end.
    const before = await typed();
    await tap(page, page.getByRole("button", { name: "Paste steps" }));
    await dialog.getByLabel("Paste here").fill("- Share the {notes}");
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await page.waitForTimeout(300);
    check((await typed()) === before, "Cancel on Paste steps changed the lines");
    await tap(page, page.getByRole("button", { name: "Paste steps" }));
    await dialog.getByLabel("Paste here").fill("1. Share the {notes}");
    await tap(page, dialog.getByRole("button", { name: "Add steps" }));
    await page.waitForTimeout(300);
    check((await typed()).endsWith("into {notes}\nShare the {notes}"), `Add steps did not add at the end: ${JSON.stringify(await typed())}`);

    // A list pasted straight into the editor comes in without its numbers.
    await box.evaluate((el) => {
      const sel = window.getSelection();
      sel.selectAllChildren(el);
      sel.collapseToEnd();
    });
    await box.evaluate((el) => {
      const data = new DataTransfer();
      data.setData("text/plain", "\n2. **File** the {notes}");
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(300);
    check((await typed()).endsWith("Share the {notes}\nFile the {notes}"), `a list pasted into the editor kept its marks: ${JSON.stringify(await typed())}`);

    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);
    check(!(await box.count()), "Save did not end the edit");
    check(/File the/.test(await page.locator(".nl-lines").innerText()), "the saved routine lost the pasted steps");

    // No name, no routine: Make routine waits for one.
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "Paste", exact: true }));
    await dialog.getByLabel("Paste here").fill("- Wake\n- Stretch");
    check(await dialog.getByRole("button", { name: "Make routine" }).isDisabled(), "Make routine is open with no name");
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
  },

  // Typing a long list in a run's document does not move the page: the box grows without collapsing it first.
  "a long list typed in a run's document keeps the page still, and the run can be ended": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Read the habits book");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const lines = page.getByLabel("The steps, one a line");
    await lines.waitFor({ state: "visible", timeout: 8000 });
    await lines.fill("List the {chapters}\nRead the {chapters}");
    await page.waitForTimeout(400);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.waitForURL(/\/focus/, { timeout: 8000 });
    const box = page.locator(".inline-step__write").first();
    if (!(await box.count())) await tap(page, page.getByRole("button", { name: "Document" }));
    await box.waitFor({ state: "visible", timeout: 8000 });
    // The phone's keyboard takes half the screen: what is left above it is about this tall.
    await page.setViewportSize({ width: 390, height: 480 });
    await box.focus();
    // Where the scroller is just before each key, and just after the step's own input handling.
    await page.evaluate(() => {
      const m = document.querySelector(".session-runner__main");
      window.__jumps = [];
      let before = 0;
      document.addEventListener("keydown", () => { before = m.scrollTop; }, true);
      window.addEventListener("input", () => { if (Math.abs(m.scrollTop - before) > 1) window.__jumps.push([before, m.scrollTop]); });
    });
    for (let i = 0; i < 30; i++) {
      await page.keyboard.type(`Chapter ${i}`);
      await page.keyboard.press("Enter");
    }
    check(await page.evaluate(() => document.querySelector(".session-runner__main").scrollTop > 0), "the list did not grow past the screen, so nothing was checked");
    const jumps = await page.evaluate(() => window.__jumps);
    check(!jumps.length, `the page jumped while typing (${jumps.length} times, e.g. ${JSON.stringify(jumps[0])})`);
    await page.setViewportSize(PHONE.viewport);
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  "a routine written inside a routine in Routines: Enter goes under it, kept when left, saved, printed back and run by its words": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Test the release");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    const typed = () => box.locator(".cm-line").evaluateAll((ls) => ls.map((l) => l.textContent).join("\n"));
    // Typed key by key: Enter after the "To …:" line goes in a level.
    await tap(page, box);
    await page.keyboard.type("To test a {feature}:");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Open {feature}");
    check((await typed()) === "To test a {feature}:\n  Open {feature}", `Enter after a To line did not go under it: ${JSON.stringify(await typed())}`);
    await box.fill(["To test a {feature}:", "  Open {feature}", "  Note the {result}", "List the {tests}", "For every test:", "  Test the {test}"].join("\n"));
    await page.waitForTimeout(400);
    check(!(await page.locator(".nl-problem-line").count()), `the lines show a problem: ${await page.locator(".nl-problem-line").allInnerTexts()}`);
    check(await box.locator(".cm-ms-call", { hasText: "Test the" }).count(), "the line is not read as running the routine written above");

    // Walked away from: a draft on Home with its own ending; coming back, the lines are as typed.
    await goHome(page);
    check((await pickUpRows(page).allInnerTexts()).some((t) => /Test the release/.test(t) && /Editing/.test(t)), "the routine being written is not on Home");
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByText("Test the release").first());
    await box.waitFor({ state: "visible", timeout: 8000 });
    check((await typed()).includes("To test a {feature}:"), "the typed lines were lost on leaving");

    // Saved: read back as its block (not handed to Steps), with nothing else in the list of routines.
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);
    check(!(await box.count()), "Save did not end the edit");
    const read = page.locator(".nl-lines");
    await read.waitFor({ state: "visible", timeout: 8000 });
    check(/To test a feature:/i.test(await read.innerText()), `the saved routine does not show its block: ${await read.innerText()}`);
    check(await read.locator(".nl-call", { hasText: "Test the" }).count(), "the saved lines do not mark the line that runs the routine");
    await shot(page, "routine-to-block");
    await page.goto(`${BASE}/workflows`);
    await page.getByText("Test the release").first().waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.getByText("Test a feature", { exact: true }).count()), "the routine written inside is listed in Routines");
    await tap(page, page.getByText("Test the release").first());
    await tap(page, page.getByRole("button", { name: "Edit" }));
    await box.waitFor({ state: "visible", timeout: 8000 });
    check((await typed()).startsWith("To test a {feature}:\n  Open {feature}\n  Note the {result}\n"), `Edit does not print the block back: ${JSON.stringify(await typed())}`);
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    await page.waitForTimeout(300);

    // It runs: the routine written inside runs each round by its words, and is stepped into.
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.waitForURL(/\/focus/, { timeout: 8000 });
    await page.locator(".srun-focus", { hasText: "List the tests" }).waitFor({ state: "visible", timeout: 8000 });
    await page.getByLabel("tests 1").fill("login");
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await page.locator(".srun-focus", { hasText: "Test a feature" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Step in" }));
    await page.locator(".srun-focus", { hasText: "Open login" }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 120: a step's verb offers the routines that do it. "Skim the chapter" with a kept "Skim a text" routine:
  // the verb is marked; tapping it opens Break down with the offer; backing out changes nothing; Use this runs it.
  "a step's verb offers the routine that does it: opened and backed out of, then used, handed what follows the verb": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Skim a text");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill(["Takes {text}", "Read the headings of {text}", "Say what {text} is about"].join("\n"));
    await page.waitForTimeout(400);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);

    await newFocus(page, "Skim the chapter");
    const verb = page.getByRole("button", { name: "Routines that skim" }).first();
    await verb.waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "verb-marked");
    await tap(page, verb);
    const offer = page.locator(".break-down-offer");
    await offer.waitFor({ state: "visible", timeout: 8000 });
    check(/Skim a text/.test(await offer.innerText()) && /text:\s*the chapter/.test(await offer.innerText()), `the offer does not show the routine and what it is handed: ${await offer.innerText()}`);
    await shot(page, "verb-offer");
    // Backed out: Cancel, and the phone's Back, leave the step as it was.
    await tap(page, page.getByRole("button", { name: "Cancel break down" }));
    check(!(await page.locator(".break-down").count()), "Break down did not close");
    await tap(page, verb);
    await offer.waitFor({ state: "visible", timeout: 8000 });
    await page.goBack();
    await page.locator(".break-down").waitFor({ state: "detached", timeout: 8000 });
    await page.locator(".srun-focus", { hasText: "Skim the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    // Writing a line of one's own hides the offer.
    await tap(page, verb);
    await smallerSteps(page).fill("Look at the pictures");
    check(!(await offer.count()), "the offer stays while lines are written");
    await tap(page, page.getByRole("button", { name: "Cancel break down" }));

    // Used: the step runs the routine, handed "the chapter", stepped into.
    await tap(page, verb);
    await tap(page, page.getByRole("button", { name: "Use Skim a text" }));
    await page.locator(".break-down").waitFor({ state: "detached", timeout: 8000 });
    await page.locator(".srun-focus", { hasText: "Read the headings of the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "verb-used");
    // Walked away and back: on Home with its ending, the run where it was.
    await goHome(page);
    check((await pickUp(page)).some((r) => /Read the headings of the chapter/.test(r)), `expected the run on Home, its value in place, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.goto(`${BASE}/focus`);
    await page.locator(".srun-focus", { hasText: "Read the headings of the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 120's follow-up: Break down's lines kept as how the step's verb is done ("Keep as how I skim"), after a
  // leading adverb; the next step with that verb is offered the routine. Switched on then cancelled, nothing is made.
  "Break down's lines kept as how a verb is done: cancelled, then kept, and offered at the next step with that verb": async (page) => {
    await newFocus(page, "Quickly skim the chapter");
    check(!(await page.getByRole("button", { name: "Routines that skim" }).count()), "a verb no routine does is marked");
    await cardMove(page, "Break down");
    await smallerSteps(page).fill("Read the headings of the chapter");
    const keep = page.getByRole("checkbox", { name: /Keep as how I skim/ });
    await keep.waitFor({ state: "visible", timeout: 8000 });
    check(/Skim a chapter/.test(await page.locator(".break-down__keep").innerText()), `the routine's name is not said: ${await page.locator(".break-down__keep").innerText()}`);
    await tap(page, keep);
    await shot(page, "verb-keep-as");
    // Backed out: Cancel makes nothing.
    await tap(page, page.getByRole("button", { name: "Cancel break down" }));
    await page.goto(`${BASE}/workflows`);
    await page.waitForTimeout(400);
    check(!(await page.getByText("Skim a chapter").count()), "Cancel kept the lines as a routine");
    // Kept: the step runs the new routine, handed the chapter.
    await page.goto(`${BASE}/focus`);
    await page.locator(".srun-focus", { hasText: "Quickly skim the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    await cardMove(page, "Break down");
    await smallerSteps(page).fill("Read the headings of the chapter");
    await tap(page, page.getByRole("checkbox", { name: /Keep as how I skim/ }));
    await tap(page, page.getByRole("button", { name: "Start the first smaller step" }));
    await page.locator(".srun-focus", { hasText: "Read the headings of the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    // The next "skim" is offered it, handed the page.
    await newFocus(page, "Skim the page");
    await tap(page, page.getByRole("button", { name: "Routines that skim" }).first());
    const offer = page.locator(".break-down-offer");
    await offer.waitFor({ state: "visible", timeout: 8000 });
    check(/Skim a chapter/.test(await offer.innerText()) && /Read the headings of the page/.test(await offer.innerText()), `the kept routine is not offered: ${await offer.innerText()}`);
    await tap(page, page.getByRole("button", { name: "Cancel break down" }));
    await endRun(page);
    await page.goto(`${BASE}/workflows`);
    await page.getByText("Skim a chapter").first().waitFor({ state: "visible", timeout: 8000 });
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 120, slice 1b: in Routines' lines, a plain step's verb a routine does is marked; tapping it lists the
  // routines; choosing one writes the line to run it, handed the rest in quotes; "Keep it a plain step" changes nothing.
  "a line's verb in Routines offers the routine that does it: kept plain, then linked, left halfway, saved and run": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Skim a text");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill(["Takes {text}", "Read the headings of {text}"].join("\n"));
    await page.waitForTimeout(400);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);

    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Study a chapter");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill(["Open the book", "Skim the chapter"].join("\n"));
    await page.waitForTimeout(400);
    const typed = () => box.locator(".cm-line").evaluateAll((ls) => ls.map((l) => l.textContent).join("\n"));
    const verb = box.locator(".cm-ms-verb", { hasText: "Skim" });
    await verb.waitFor({ state: "visible", timeout: 8000 });
    check(!(await box.locator(".cm-ms-verb", { hasText: "Open" }).count()), "a verb no routine does is marked");
    await shot(page, "verb-line-marked");
    // Backed out: Keep it a plain step changes nothing.
    await tap(page, verb);
    const sheet = page.getByRole("dialog", { name: "Routines that skim" });
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "verb-line-sheet");
    await tap(page, sheet.getByRole("button", { name: "Keep it a plain step" }));
    await sheet.waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
    check((await typed()) === "Open the book\nSkim the chapter", `Keep it a plain step changed the lines: ${JSON.stringify(await typed())}`);
    // Linked: the line runs the routine, handed "the chapter".
    await tap(page, verb);
    await tap(page, page.getByRole("dialog", { name: "Routines that skim" }).getByRole("button", { name: "Run Skim a text" }));
    await page.waitForTimeout(400);
    check((await typed()) === 'Open the book\nSkim "the chapter"', `the line was not linked: ${JSON.stringify(await typed())}`);
    check(await box.locator(".cm-ms-call").count(), "the linked line is not marked as running a routine");
    // Walked away halfway: the draft is on Home with its ending, and the lines are kept.
    await goHome(page);
    check((await pickUpRows(page).allInnerTexts()).some((t) => /Study a chapter/.test(t)), "the routine being written is not on Home");
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByText("Study a chapter").first());
    await box.waitFor({ state: "visible", timeout: 8000 });
    check((await typed()).includes('Skim "the chapter"'), `the linked line was lost on leaving: ${JSON.stringify(await typed())}`);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);
    const read = page.locator(".nl-lines");
    await read.waitFor({ state: "visible", timeout: 8000 });
    check(/Skim "the chapter"/.test(await read.innerText()), `the saved routine does not print the linked line: ${await read.innerText()}`);
    await shot(page, "verb-line-saved");
    // Run: the line runs Skim a text, handed the chapter.
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.waitForURL(/\/focus/, { timeout: 8000 });
    await page.locator(".srun-focus", { hasText: "Open the book" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await tap(page, page.getByRole("button", { name: "Step in" }));
    await page.locator(".srun-focus", { hasText: "Read the headings of the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 120, slice 2: in ThinkPad's routine thread, a step's verb a writing routine does is marked; a tap opens the
  // list with those first; Close starts nothing; choosing one runs it in a thread of its own.
  "a routine thread's step verb offers the routine that does it: closed, then used, left halfway and ended from Home": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Say it plainly");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const lines = page.getByLabel("The steps, one a line");
    await lines.waitFor({ state: "visible", timeout: 8000 });
    await lines.fill("Write it in one plain sentence");
    await page.waitForTimeout(400);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);

    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Verb thread check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("Overload is what holds me back most.");
    await tap(page, page.getByTitle(/^Reflect/));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    await tap(page, page.locator(".thinkpad-mini-picker").getByRole("button", { name: "Doubt", exact: true }));
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    await view.locator("textarea").fill("Too much on is the cause.");
    await tap(page, view.getByRole("button", { name: "Next" }));
    const verb = view.getByRole("button", { name: "Routines that say" });
    await verb.waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "verb-thread-marked");
    await tap(page, verb);
    await view.locator(".pipe__pick").waitFor({ state: "visible", timeout: 8000 });
    check(/Say it plainly/.test(await view.locator(".pipe__routine").first().innerText()), `the routine that does the verb is not first: ${await view.locator(".pipe__routine").first().innerText()}`);
    // Closed: nothing starts.
    await tap(page, view.locator(".pipe__pick").getByRole("button", { name: "Close" }));
    check(!(await view.locator(".pipe__call").count()), "closing the list started a call");
    // Used: it runs in a thread of its own; walked away from, every row on Home can be ended.
    await tap(page, verb);
    await tap(page, view.locator(".pipe__routine").first());
    await page.locator(".pipe .pipe__now").waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 120, slice 2: a goal's step verb a routine does is marked; a tap offers it as the way to do the step;
  // Cancel changes nothing; Start works it out as a goal of its own, on Home with its ending.
  "a goal step's verb offers the routine that does it: cancelled, then started as a way, ended from Home": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("List it out");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const lines = page.getByLabel("The steps, one a line");
    await lines.waitFor({ state: "visible", timeout: 8000 });
    await lines.fill("Write each {point} on a line");
    await page.waitForTimeout(400);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);

    await startGoal(page, "A garden shed", undefined, null);
    const step = page.locator(".goals__step");
    const verb = step.getByRole("button", { name: "Routines that list" });
    await verb.waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "verb-goal-marked");
    await tap(page, verb);
    const dialog = page.locator(".v-dialog");
    await dialog.getByText("Which is closest?").waitFor({ state: "visible", timeout: 8000 });
    check(/List it out/.test(await dialog.innerText()), `the routine is not offered: ${await dialog.innerText()}`);
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await page.waitForTimeout(300);
    const before = await step.locator(".goals__words").first().innerText();
    check(/^List what/.test(before), `Cancel moved the goal: ${before}`);
    await tap(page, verb);
    await dialog.getByText("Which is closest?").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, dialog.getByRole("button", { name: "Start" }));
    await page.waitForTimeout(800);
    await goHome(page);
    check((await pickUp(page)).some((r) => /List it out/.test(r)), `expected the way being worked on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 120's follow-up: in Routines, a step's verb with lines under it is marked (a routine doing it or none) and
  // offers to keep them as how the verb is done;
  // Keep it a plain step changes nothing; Keep writes a "To …:" block the step runs; left halfway it is kept; once saved,
  // another routine's step with the verb is offered it.
  "lines under a step's verb in Routines kept as how the verb is done: kept plain, then kept, left halfway, saved and offered": async (page) => {
    const box = page.getByLabel("The steps, one a line");
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Study a page");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    await box.waitFor({ state: "visible", timeout: 8000 });
    const start = ["Open the book", "Skim the page", "  Read the headings of the page", "  Note what repeats"].join("\n");
    await box.fill(start);
    await page.waitForTimeout(400);
    const typed = () => box.locator(".cm-line").evaluateAll((ls) => ls.map((l) => l.textContent).join("\n"));
    // No routine skims yet: the verb is marked because the step has lines under it; Open, with none, is not.
    const verb = box.locator(".cm-ms-verb", { hasText: "Skim" });
    await verb.waitFor({ state: "visible", timeout: 8000 });
    check(!(await box.locator(".cm-ms-verb", { hasText: "Open" }).count()), "a step with nothing under it and no routine is marked");
    await tap(page, verb);
    const sheet = page.getByRole("dialog", { name: "Routines that skim" });
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    await sheet.getByText("No routine does “skim” yet").waitFor({ state: "visible", timeout: 8000 });
    const keep = sheet.getByRole("button", { name: /Keep these lines as how I skim/ });
    await keep.waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "verb-line-keep");
    // Backed out: nothing changes.
    await tap(page, sheet.getByRole("button", { name: "Keep it a plain step" }));
    await sheet.waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
    check((await typed()) === start, `Keep it a plain step changed the lines: ${JSON.stringify(await typed())}`);
    // Kept: a To-block above the step, which runs it handed "the page".
    await tap(page, verb);
    await tap(page, page.getByRole("dialog", { name: "Routines that skim" }).getByRole("button", { name: /Keep these lines as how I skim/ }));
    await page.waitForTimeout(400);
    const kept = ["Open the book", "To skim a {page}:", "  Read the headings of {page}", "  Note what repeats", 'Skim "the page"'].join("\n");
    check((await typed()) === kept, `the lines were not kept as a block: ${JSON.stringify(await typed())}`);
    check(!(await page.locator(".cm-ms-problem-line").count()), "the kept block reads with a problem");
    await shot(page, "verb-line-kept");
    // Walked away halfway: the draft is on Home with its ending, and the block is kept.
    await goHome(page);
    check((await pickUpRows(page).allInnerTexts()).some((t) => /Study a page/.test(t)), "the routine being written is not on Home");
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByText("Study a page").first());
    await box.waitFor({ state: "visible", timeout: 8000 });
    check((await typed()).includes("To skim a {page}:"), `the block was lost on leaving: ${JSON.stringify(await typed())}`);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);
    // Offered elsewhere: another routine's step that skims lists it.
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Read up");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill("Skim the article");
    await page.waitForTimeout(400);
    await tap(page, box.locator(".cm-ms-verb", { hasText: "Skim" }));
    const other = page.getByRole("dialog", { name: "Routines that skim" });
    await other.getByRole("button", { name: "Run Skim a page" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, other.getByRole("button", { name: "Keep it a plain step" }));
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 120's follow-up: in ThinkPad's routine thread, a step is broken down from ⋯ into lines of its own; Cancel
  // starts nothing; worked through, a thread runs them and, ticked, they are kept as how the step's verb is done.
  "a routine thread's step broken down and kept as how its verb is done: cancelled, then worked, left and ended from Home": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Break down check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("Overload is what holds me back most.");
    await tap(page, page.getByTitle(/^Reflect/));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    await tap(page, page.locator(".thinkpad-mini-picker").getByRole("button", { name: "Doubt", exact: true }));
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    await view.locator("textarea").fill("Too much on is the cause.");
    await tap(page, view.getByRole("button", { name: "Next" }));
    await page.waitForTimeout(300);
    await view.locator(".pipe__now textarea, textarea.pipe__field").first().fill("Less on would help.");
    const openBreak = async () => {
      await tap(page, view.getByRole("button", { name: "More for this step" }));
      await tap(page, page.locator(".v-list-item", { hasText: "Break it down…" }));
      await view.locator(".pipe__break").waitFor({ state: "visible", timeout: 8000 });
    };
    // Backed out: Cancel starts nothing.
    await openBreak();
    await tap(page, view.locator(".pipe__break").getByRole("button", { name: "Cancel" }));
    check(!(await view.locator(".pipe__break").count()), "Cancel left the panel open");
    check(!(await view.locator(".pipe__call").count()), "Cancel started a call");
    // Worked through, kept.
    await openBreak();
    await view.locator("#pipe-break").fill("Name the claim\nWrite what would be true instead");
    await tap(page, view.getByText("Keep as how I say"));
    await shot(page, "verb-thread-break");
    await tap(page, view.getByRole("button", { name: "Work through these" }));
    await page.locator(".pipe .pipe__now").waitFor({ state: "visible", timeout: 8000 });
    check(/Name the claim/.test(await page.locator(".pipe .pipe__now").innerText()), `the thread does not run the lines: ${await page.locator(".pipe .pipe__now").innerText()}`);
    await page.getByText("Kept as “Say”").waitFor({ state: "visible", timeout: 8000 });
    // Walked away: every row on Home can be ended, and the routine is kept in the library.
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
    await page.goto(`${BASE}/workflows`);
    await page.getByText("Say", { exact: true }).first().waitFor({ state: "visible", timeout: 8000 });
  },

  // Revision 120's follow-up: a verb anywhere in the step ("Before class, skim the chapter") is marked where it stands,
  // offered and handed what follows it; Cancel changes nothing; used, the run steps in; left, Home ends every row.
  "a verb later in a step offers the routine that does it: marked where it stands, cancelled, then used and ended from Home": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "New", exact: true }));
    await page.getByLabel("What is it called?").fill("Skim a text");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
    const box = page.getByLabel("The steps, one a line");
    await box.waitFor({ state: "visible", timeout: 8000 });
    await box.fill(["Takes {text}", "Read the headings of {text}"].join("\n"));
    await page.waitForTimeout(400);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.waitForTimeout(400);

    await newFocus(page, "Before class, skim the chapter");
    const verb = page.getByRole("button", { name: "Routines that skim" }).first();
    await verb.waitFor({ state: "visible", timeout: 8000 });
    check((await verb.innerText()).trim() === "skim", `the marked word is not the verb: ${await verb.innerText()}`);
    await shot(page, "verb-anywhere");
    await tap(page, verb);
    const offer = page.locator(".break-down-offer");
    await offer.waitFor({ state: "visible", timeout: 8000 });
    check(/text:\s*the chapter/.test(await offer.innerText()), `the offer does not hand what follows the verb: ${await offer.innerText()}`);
    await tap(page, page.getByRole("button", { name: "Cancel break down" }));
    await page.locator(".srun-focus", { hasText: "Before class, skim the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, verb);
    await tap(page, page.getByRole("button", { name: "Use Skim a text" }));
    await page.locator(".srun-focus", { hasText: "Read the headings of the chapter" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
  },

  // A pad's quick actions (⋯ or a long press): Rename and Delete, Delete undone from its notice.
  "a pad on ThinkPad's list is renamed and deleted from its quick actions, and Undo or a reload keeps it": async (page) => {
    await padWithThread(page);
    await goHome(page);
    const rowsBefore = (await pickUp(page)).length;
    check(rowsBefore > 0, "the pad's thread is not on Pick up");
    await page.goto(`${BASE}/thinkpad`);
    const tile = padTile(page, "Leave-halfway check");

    // Open the menu, then back out by tapping elsewhere: nothing changes.
    await tap(page, tile.getByRole("button", { name: /^Actions for/ }));
    await menuItem(page, "Delete").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.locator(".thinkpad-welcome__heading"));
    check(!(await menuItem(page, "Delete").count()), "the quick actions did not close on a tap elsewhere");
    check(await tile.count(), "backing out of the menu removed the pad");

    // A long press opens the same menu and does not open the pad.
    await longPress(page, tile.locator(".thinkpad-doc-card"));
    await menuItem(page, "Rename").waitFor({ state: "visible", timeout: 8000 });
    check(await page.locator(".thinkpad-welcome").count(), "the long press opened the pad");
    const selected = await page.evaluate(() => String(window.getSelection()));
    check(!selected.trim(), `the long press selected text: "${selected}"`);

    // Rename, cancelled; then saved.
    await tap(page, menuItem(page, "Rename"));
    await page.getByRole("button", { name: "Cancel" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    await tap(page, tile.getByRole("button", { name: /^Actions for/ }));
    await tap(page, menuItem(page, "Rename"));
    await page.getByLabel("Pad title").fill("Renamed pad");
    await tap(page, page.getByRole("button", { name: "Save" }));
    const renamed = padTile(page, "Renamed pad");
    check(await renamed.count(), "Rename did not change the card's title");

    // Delete, then Undo.
    await tap(page, renamed.getByRole("button", { name: /^Actions for/ }));
    await tap(page, menuItem(page, "Delete"));
    check(!(await renamed.count()), "Delete left the card on the list");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check(await renamed.count(), "Undo did not bring the pad back");

    // Delete, then reload inside the Undo window: the pad is kept.
    await tap(page, renamed.getByRole("button", { name: /^Actions for/ }));
    await tap(page, menuItem(page, "Delete"));
    await page.reload();
    await renamed.first().waitFor({ state: "visible", timeout: 8000 });

    // Delete and walk away: it is gone, and so is its row on Pick up.
    await tap(page, renamed.getByRole("button", { name: /^Actions for/ }));
    await tap(page, menuItem(page, "Delete"));
    await tap(page, page.locator(".thinkpad-appbar-content").getByRole("button", { name: "Home" }));
    await page.waitForTimeout(800);
    await goHome(page);
    check((await pickUp(page)).length < rowsBefore, "the deleted pad's thread is still on Pick up");
    await page.goto(`${BASE}/thinkpad`);
    await page.waitForTimeout(800);
    check(!(await renamed.count()), "the deleted pad came back");
  },

  // The Open dialog has the same quick actions.
  "a pad is deleted from the Open dialog's quick actions with Undo": async (page) => {
    await padWithThread(page);
    await goHome(page);
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.getByRole("button", { name: "Open a pad" }));
    const card = page.locator(".doc-card", { hasText: "Leave-halfway check" });
    await tap(page, card.getByRole("button", { name: /^Actions for/ }));
    await tap(page, menuItem(page, "Delete"));
    check(!(await card.count()), "Delete left the card in the Open dialog");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check(await card.count(), "Undo did not bring the pad back to the Open dialog");
  },

  // Revision 77: New and Open are in ThinkPad's bar; each opens, and each backs out by tap.
  "New and Open in ThinkPad's bar open and close by tap, and leave nothing waiting": async (page) => {
    await padWithThread(page);
    const bar = page.locator(".thinkpad-appbar-content");
    for (const name of ["Home", "New pad", "Open a pad"]) {
      const box = await bar.getByRole("button", { name }).boundingBox();
      check(box && box.x >= 0 && box.x + box.width <= 390, `"${name}" is off the edge of the bar: ${JSON.stringify(box)}`);
    }
    await tap(page, bar.getByRole("button", { name: "Open a pad" }));
    await page.getByRole("button", { name: "Close" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Close" }));
    await tap(page, bar.getByRole("button", { name: "New pad" }));
    await page.locator(".thinkpad-new-dialog").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Just start writing" }));
    await page.waitForTimeout(400);
    await tap(page, bar.getByRole("button", { name: "Open a pad" }));
    await tap(page, page.locator(".v-dialog .thinkpad-doc-card, .v-dialog [class*=card]", { hasText: "Leave-halfway check" }));
    check(await page.locator(".drill-bar, .ProseMirror").count(), "the pad did not reopen from Open");
    await goHome(page);
  },

  // Revision 95: where a pad landed. Backed out of, nothing is stated; stated, it is at the top of the pad and of its
  // tile (after a reload too), with Undo; taken back, it is gone. Nothing is listed on Home for it.
  "a pad's answer: backed out of states nothing; stated, it shows on the pad and its tile; undone and taken back by tap": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("What to build next?");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("Log is closer to done, and its data already exists.");
    await page.waitForTimeout(500);
    const openSheet = async () => {
      await tap(page, page.locator(".thinkpad-appbar-content").getByRole("button", { name: "More" }));
      await tap(page, page.locator(".v-list-item", { hasText: /the answer…/ }));
      await page.locator('[aria-label="State the answer"]').waitFor({ state: "visible", timeout: 8000 });
    };
    const band = page.locator('[aria-label="Where this pad landed"]');
    const sheet = page.locator('[aria-label="State the answer"]');
    // Back out: nothing stated.
    await openSheet();
    await sheet.locator("textarea").first().fill("Not this");
    await tap(page, sheet.getByRole("button", { name: "Cancel" }));
    check(!(await band.count()), "Cancel stated an answer");
    // State it, Decided; Undo takes it back; state it again.
    await openSheet();
    await tap(page, sheet.getByRole("button", { name: "Decided" }));
    await sheet.locator("textarea").first().fill("Ship Log as its own tool first.");
    await tap(page, sheet.getByRole("button", { name: "Save" }));
    await band.waitFor({ state: "visible", timeout: 8000 });
    check(/Decided[\s\S]*Ship Log as its own tool first\./.test(await band.innerText()), `the answer is not on the pad: ${await band.innerText()}`);
    await shot(page, "pad-answer");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check(!(await band.count()), "Undo did not take the answer back");
    await openSheet();
    await tap(page, sheet.getByRole("button", { name: "Decided" }));
    await sheet.locator("textarea").first().fill("Ship Log as its own tool first.");
    await tap(page, sheet.getByRole("button", { name: "Save" }));
    await band.waitFor({ state: "visible", timeout: 8000 });
    // Nothing on Home for it; its tile shows it, after a reload.
    await goHome(page);
    check(!(await pickUp(page)).some((r) => /build next/.test(r)), `an answered pad is listed as unfinished: ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    await tap(page, page.getByRole("button", { name: "Open ThinkPad" }));
    const tile = page.locator(".thinkpad-doc-card", { hasText: "What to build next?" });
    await tile.waitFor({ state: "visible", timeout: 8000 });
    check(/Decided[\s\S]*Ship Log as its own tool first\./.test(await tile.innerText()), `the tile does not show the answer: ${await tile.innerText()}`);
    await shot(page, "pad-answer-tile");
    // Taken back from the pad: gone from the pad.
    await tap(page, tile);
    await band.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, band.getByRole("button", { name: "Change" }));
    await tap(page, sheet.getByRole("button", { name: "Take back" }));
    check(!(await band.count()), "Take back left the answer on the pad");
  },

  // Out to Home in the app (no reload) and back: ThinkPad opens on the document list, not the last pad.
  "leaving a pad for Home and opening ThinkPad again shows the document list": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Left for Home");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("Some words.");
    await page.waitForTimeout(500);
    await tap(page, page.locator(".thinkpad-appbar-content").getByRole("button", { name: "Home" }));
    await page.waitForURL((u) => new URL(u).pathname === "/", { timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Open ThinkPad" }));
    await page.locator(".thinkpad-welcome").waitFor({ state: "visible", timeout: 8000 });
    check(await page.locator(".thinkpad-doc-card", { hasText: "Left for Home" }).count(), "the pad left for Home is not on the document list");
    await tap(page, page.locator(".thinkpad-doc-card", { hasText: "Left for Home" }));
    check((await page.locator(".ProseMirror").innerText()).includes("Some words."), "the pad did not open with its words");
  },

  // A dictation keyboard on an iPhone (Wispr Flow) sends Return and the rest of a transcript together. ProseMirror's
  // iOS Return workaround dropped everything after the first paragraph; src/thinkpad/editor/iosReturn.js keeps it.
  "a transcript of several paragraphs dictated on an iPhone is kept whole": async (page) => {
    await page.context().addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "vendor", { get: () => "Apple Computer, Inc." });
      Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 5 });
    });
    const paras = ["Who, what, where, why and how.", "Why tracks causality.", "Where is much the same."];
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Dictated");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type(paras[0]);
    // What iOS does with a keyboard's "\n\n…rest": a Return keydown, then the browser's own paragraph and text insertion.
    await page.evaluate((rest) => {
      document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
      document.execCommand("insertParagraph");
      document.execCommand("insertText", false, rest);
    }, paras.slice(1).join("\n"));
    await page.waitForTimeout(900);
    await tap(page, page.locator(".thinkpad-appbar-content").getByRole("button", { name: "Home" }));
    await page.reload();
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-doc-card", { hasText: "Dictated" }));
    const kept = await page.locator(".ProseMirror").innerText();
    for (const p of paras) check(kept.includes(p), `"${p}" was lost: the pad holds ${JSON.stringify(kept)}`);
  },

  // Revision 79: a routine run in a thread shows through a view; only its last answer comes back; left halfway it is
  // an ordinary thread, kept across a reload and ended from Home. Revision 116: it reads as a thread, one step at a
  // time, with Back · ⋯ · Next, and the last step's Resolve sends its answer back.
  "a routine in a thread unfolds one step at a time, is kept when left halfway, and only its result comes back": async (page) => {
    await padWithThread(page, { write: "" });
    // An empty thread offers a routine in the page, not in a bar.
    check(!(await page.getByTitle(/^Use a routine here/).count()), "the bar still has a Routine button while the page offers one");
    await tap(page, page.locator(".routine-offer").getByRole("button", { name: "Choose a routine" }));
    await tap(page, page.locator(".rt-pick__item", { hasText: "Clarify the problem" }).locator("label").first());
    await tap(page, page.getByRole("button", { name: "Use this routine" }));
    const pipe = page.locator(".pipe");
    await pipe.waitFor({ state: "visible", timeout: 8000 });
    // One step is open under the passage, shown once; the steps ahead are not listed until asked for from ⋯.
    check(await pipe.locator("textarea").count() === 1, "more than one step takes an answer at once");
    check((await pipe.locator(".pipe__given").innerText()).includes("stalled"), "the passage is not shown at the top");
    const total = await stepTotal(pipe);
    check(total >= 2, `the step count is not shown: ${total}`);
    check(!(await pipe.locator(".pipe__locked").count()), "the steps ahead are listed without being asked for");
    check(!(await page.locator(".drill-bar").getByRole("button", { name: /^Resolve/ }).count()), "the bar still has Resolve in a routine thread");
    check(!(await page.locator(".drill-bar__intent-chevron").count()), "the title still opens a path in a routine thread");
    await stepMenu(page, "Show the steps ahead");
    check(await pipe.locator(".pipe__locked").count() === total - 1, "the steps ahead are not shown from ⋯");
    check(await pipe.locator("textarea").count() === 1, "looking ahead opened a field");
    for (const el of [pipe.locator(".pipe__now"), pipe.getByRole("button", { name: "Next" }), pipe.getByRole("button", { name: "More for this step" })]) {
      const box = await el.boundingBox();
      check(box && box.x >= 0 && box.x + box.width <= 391 && box.y + box.height <= 844, `a part of the step is off the phone's screen: ${JSON.stringify(box)}`);
    }

    // Start, then walk away: half an answer typed, not passed.
    await tap(page, pipe.locator("textarea"));
    await page.keyboard.type("Some weeks I did add weight.");
    await page.waitForTimeout(500);
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one Pick up row, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
    await page.reload();
    await page.waitForTimeout(1000);
    await goHome(page);
    await tap(page, page.locator('section[aria-label="Pick up"] li .home-loops__row').first());
    await pipe.waitFor({ state: "visible", timeout: 8000 });
    check((await pipe.locator("textarea").inputValue()) === "Some weeks I did add weight.", "the answer was not kept across a reload");

    // The same thread as text, and back.
    await stepMenu(page, "Write it as text");
    await page.locator(".ProseMirror").waitFor({ state: "visible", timeout: 8000 });
    check((await page.locator(".ProseMirror").innerText()).includes("Some weeks I did add weight."), "the text does not hold the answer");
    await tap(page, page.getByTitle("Show this routine step by step"));
    await pipe.waitFor({ state: "visible", timeout: 8000 });

    // Go through it: what each step gave stays above the next, as the thread grows.
    const walk = async (from, last, { resolve = true } = {}) => {
      for (let n = from; n <= total; n += 1) {
        await tap(page, pipe.locator("textarea"));
        await page.keyboard.type(n === total ? last : `Answer ${n}.`);
        if (n === total && !resolve) return;
        await tap(page, pipe.getByRole("button", { name: n === total ? "Resolve" : "Next" }));
        if (n < total) check((await pipe.locator(".pipe__done").allInnerTexts()).join(" | ").includes(n === 1 ? "Some weeks" : `Answer ${n}.`), `what step ${n} gave is not above step ${n + 1}`);
      }
    };
    await tap(page, pipe.getByRole("button", { name: "Next" }));
    check((await pipe.locator(".pipe__done").first().innerText()).includes("Some weeks I did add weight."), "what step 1 gave is not above step 2");
    // Back opens the step before to change it; Cancel returns without changing anything.
    await tap(page, pipe.getByRole("button", { name: "Back" }));
    check((await pipe.locator(".pipe__count").innerText()).startsWith("Step 1 of") && (await pipe.locator("textarea").inputValue()) === "Some weeks I did add weight.", "Back does not open the step before with its answer");
    await tap(page, pipe.getByRole("button", { name: "Cancel" }));
    check((await pipe.locator(".pipe__count").innerText()).startsWith("Step 2 of"), "Cancel does not return to the open step");
    await walk(2, "A first result.", { resolve: false }); // the last step written, not yet resolved

    // Change an earlier answer: the later steps are gone through again.
    await tap(page, pipe.locator(".pipe__done").first());
    await pipe.locator("textarea").fill("Most weeks I added nothing.");
    await tap(page, pipe.getByRole("button", { name: "Next" }));
    check((await pipe.locator(".pipe__count").innerText()).startsWith("Step 2 of") && await pipe.locator("textarea").count() === 1, "changing step 1 did not send the later steps round again");
    check((await pipe.locator(".pipe__before").innerText()).includes(total === 2 ? "A first result." : "Answer 2."), "what the step held last time is not shown");

    // The last step's Resolve: the last output is the result, and only it goes up.
    await walk(2, "The plan is fine; my sleep is not.");
    await page.waitForTimeout(900);
    const body = await page.locator("body").innerText();
    check(body.includes("The plan is fine; my sleep is not."), "the result did not come back to the page");
    check(!body.includes("Most weeks I added nothing."), "the working came back with the result");
  },

  // Reported by Miguel on his phone: with the thread bar opened, Resolve and Set aside were pushed off the screen.
  "the thread bar opened on a phone keeps Back, Set aside, Resolve and Peek on the screen": async (page) => {
    await padWithThread(page);
    await tap(page, page.locator(".drill-bar__intent"));
    await page.locator(".drill-bar__thread").waitFor({ state: "visible", timeout: 8000 });
    await page.waitForTimeout(400);
    const { width } = page.viewportSize();
    for (const name of ["Back", "Set aside", /^Resolve/, /^Peek/]) {
      const box = await page.locator(".drill-bar").getByRole("button", { name }).first().boundingBox();
      check(box && box.x >= 0 && box.x + box.width <= width + 0.5, `"${name}" is off the screen with the thread bar opened (${box ? Math.round(box.x) : "no box"})`);
    }
    await tap(page, page.locator(".drill-bar").getByRole("button", { name: "Set aside" }));
    await goHome(page);
    check((await pickUp(page)).length === 0, "Set aside from the opened bar did not end the thread");
  },

  "a thread left unfinished can be set aside from Home": async (page) => {
    await padWithThread(page);
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one Pick up row, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check((await pickUp(page)).length === 0, "the row is still listed after Set aside");
    await page.reload();
    await page.waitForTimeout(1000);
    check((await pickUp(page)).length === 0, "the row came back after a reload");
  },

  // Revision 79: a tag that has a routine is a move. One tap on a passage opens the thread with the routine in it.
  "a move with a routine runs in one tap, and left halfway it can be ended from Home": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("One-tap move check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("I have stalled at the same weight for a month.");
    await tap(page, page.getByTitle(/^Reflect/));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    // Only what runs a routine is offered: Doubt ships with one; Expand and Flag have none.
    const picker = page.locator(".thinkpad-mini-picker");
    check(await picker.getByRole("button", { name: "Doubt" }).count() === 1, "Doubt is not offered at the passage");
    for (const gone of ["Expand", "Flag", "Question"]) check(!(await picker.getByRole("button", { name: gone, exact: true }).count()), `"${gone}" is offered though it runs nothing`);
    check(await picker.getByRole("button", { name: "Thread" }).count() === 1, "a plain thread is no longer offered");
    await tap(page, page.getByRole("button", { name: "Doubt" }));
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    check((await view.locator(".pipe__now").innerText()).includes("Say its one claim in a plain sentence"), "the move's first step is not open");
    check((await view.locator(".pipe__given").innerText()).includes("stalled"), "the passage is not shown at the top");
    check(await view.locator("textarea").count() === 1 && await stepTotal(view) === 6 && !(await view.locator(".pipe__locked").count()), "the move does not unfold one step at a time");
    // No step is optional, and a choice gives its option: go through to the verdict and pick one.
    for (let n = 1; n <= 4; n += 1) {
      await view.locator("textarea").fill(`Answer ${n}.`);
      await tap(page, view.getByRole("button", { name: "Next" }));
    }
    check(!(await view.locator("textarea").count()) && await view.getByRole("radio").count() === 3, "the verdict is not a choice of three");
    check(await view.getByRole("button", { name: "Next" }).isDisabled(), "a choice can be passed without choosing");
    await tap(page, view.getByRole("radio", { name: "It needs narrowing" }));
    await tap(page, view.getByRole("button", { name: "Next" }));
    check((await view.locator(".pipe__count").innerText()).startsWith("Step 6 of 6") && (await view.locator(".pipe__done").allInnerTexts()).join(" | ").includes("It needs narrowing"), "the last step is not open under the verdict");
    check(!(await page.locator(".routine-offer").count()), "a routine is still offered in a thread that already runs one");
    // Walk away at the last step, half written.
    await tap(page, view.locator("textarea").first());
    await page.keyboard.type("Some weeks I did add weight.");
    await page.waitForTimeout(500);
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one Pick up row, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 79: a move need not tag the passage, and a choice can be made from a list the person wrote.
  "a routine that tags nothing runs in one tap, chooses from a list written earlier, and can be ended from Home": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Written-list choice check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("I keep going back and forth on whether to move.");
    await tap(page, page.getByTitle(/^Reflect/));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    const picker = page.locator(".thinkpad-mini-picker");
    await picker.waitFor({ state: "visible", timeout: 8000 });
    // Every move, the plain thread and the way out of the picker are on the screen at phone width.
    for (const name of ["Doubt", "Find the question", "Decide", "Weigh options", "Thread", "Dismiss"]) {
      const box = await picker.getByRole("button", { name, exact: true }).boundingBox();
      check(box && box.x >= 0 && box.x + box.width <= 390 && box.y >= 0 && box.y + box.height <= 844, `"${name}" is not on the screen in the passage picker: ${JSON.stringify(box)}`);
    }
    await tap(page, picker.getByRole("button", { name: "Decide", exact: true }));
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    check((await view.locator(".pipe__now").innerText()).includes("State the decision to be made"), "the routine's first step is not open");
    check((await view.locator(".pipe__given").innerText()).includes("back and forth"), "the passage is not shown at the top");
    const answers = ["Whether to move this year.", "Move\nStay\nDo nothing", "A case for each.", "Where each loses."];
    for (const a of answers) {
      await view.locator("textarea").fill(a);
      await tap(page, view.getByRole("button", { name: "Next" }));
    }
    // The fifth step is a choice, and its options are the lines written at the second.
    const radios = view.getByRole("radio");
    check(!(await view.locator("textarea").count()) && await radios.count() === 3, `the leading option is not a choice of the three written, saw ${await radios.count()}`);
    check((await radios.allInnerTexts()).join("|") === "Move|Stay|Do nothing", `the options are not the list written: ${(await radios.allInnerTexts()).join("|")}`);
    await tap(page, view.getByRole("radio", { name: "Stay", exact: true }));
    await tap(page, view.getByRole("button", { name: "Next" }));
    check((await view.locator(".pipe__done").allInnerTexts()).join(" | ").includes("Stay"), "what was chosen is not above the next step");
    // Walk away with four steps still to go.
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one Pick up row, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
  },

  // Miguel, 2026-12-05: a step in a routine can call a routine; its output is the step's answer. Revision 116: the
  // call is made from the step's ⋯ ("Use a routine for this step…"); a plain thread or a move is no longer offered there.
  "a step in a routine calls a routine of its own, takes what it gives as its answer, and left halfway it can be ended from Home": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Step call check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("Overload is what holds me back most.");
    await tap(page, page.getByTitle(/^Reflect/));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    await tap(page, page.locator(".thinkpad-mini-picker").getByRole("button", { name: "Doubt", exact: true }));
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    // A routine has no output until its last step gives one: nothing offers to resolve it, and Next waits for words.
    check(!(await page.getByRole("button", { name: /^Resolve/ }).count()), "Resolve is offered before the routine has an output");
    check(await view.getByRole("button", { name: "Next" }).isDisabled(), "Next is offered with nothing written");
    await view.locator("textarea").fill("Too much on is the cause.");
    await tap(page, view.getByRole("button", { name: "Next" }));
    // The second step's ⋯ offers a routine, and no plain thread or move.
    const items = await stepMenuItems(page);
    check(items.includes("Use a routine for this step…"), `a step does not offer a routine: ${JSON.stringify(items)}`);
    for (const gone of ["A thread", "Doubt", "Decide", "Find the question", "Weigh options"]) check(!items.includes(gone), `"${gone}" is still offered to a step`);
    check(!(await view.locator(".pipe__calls").count()), "the row of calls is still under the step");
    await stepMenu(page, "Use a routine for this step…");
    await view.locator(".pipe__find").fill("weak");
    await tap(page, view.locator(".pipe__routine").first());
    await page.locator(".pipe .pipe__now").waitFor({ state: "visible", timeout: 8000 });
    check((await page.locator(".pipe .pipe__now").innerText()).includes("Suppose it is months on"), "the routine called is not running in the thread opened");
    // Walk away with the call open: the routine's thread and the one it called are both on Home, each with an ending.
    await goHome(page);
    check((await pickUp(page)).length === 2, `expected two Pick up rows, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
    await goHome(page);
    await tap(page, page.locator('section[aria-label="Pick up"] li .home-loops__row').first());
    await page.waitForTimeout(800);
    // Wherever the row opens, the step waiting on the call says so and leads back to it.
    if (await view.locator(".pipe__call").count()) {
      check(!(await view.locator("textarea").count()), "the step waiting on its call takes an answer");
      await tap(page, view.getByRole("button", { name: "Continue it" }));
      await page.waitForTimeout(800);
    }
    // Go through the called routine; its last step's Resolve gives the step its answer.
    let last = "";
    for (let i = 0; i < 12; i += 1) {
      await page.locator(".pipe .pipe__now").waitFor({ state: "visible", timeout: 8000 });
      if (await view.getByRole("radio").count()) await tap(page, view.getByRole("radio").first());
      else { last = `Call answer ${i + 1}.`; await view.locator("textarea").fill(last); }
      const btn = view.getByRole("button", { name: /^(Next|Resolve)$/ });
      const name = (await btn.innerText()).trim();
      await tap(page, btn);
      if (name === "Resolve") break;
    }
    await page.waitForTimeout(800);
    await view.locator("textarea").waitFor({ state: "visible", timeout: 8000 });
    check((await view.locator("textarea").inputValue()) === last, `the call's result is not the step's answer: "${await view.locator("textarea").inputValue()}" (expected "${last}")`);
    check(!(await view.locator(".pipe__call").count()), "the step still waits after its call resolved");
    await tap(page, view.getByRole("button", { name: "Next" }));
    check((await view.locator(".pipe__done").allInnerTexts()).join(" | ").includes(last), "what the call gave is not above the next step");
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Miguel, 2026-12-05: a step is answered as it stands, or drilled into for the practice behind it; never required.
  "a step is answered as it stands or worked step by step through its own breakdown; a choice drilled into is still that choice, and left halfway it can be ended from Home": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Breakdown check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("Overload is what holds me back most.");
    await tap(page, page.getByTitle(/^Reflect/));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    await tap(page, page.locator(".thinkpad-mini-picker").getByRole("button", { name: "Find the question", exact: true }));
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    // The first step offers its breakdown from ⋯, and does not need it: answered as it stands.
    check((await stepMenuItems(page)).includes("Work it step by step"), "the step's breakdown is not offered from ⋯");
    await view.locator("textarea").fill("How much is too much?\nWhy does it build up now?");
    await tap(page, view.getByRole("button", { name: "Next" }));
    // The second step is a choice from those lines; its breakdown is offered, and no other call is.
    const choices = view.locator(".pipe__now .pipe__choice");
    check((await choices.allInnerTexts()).join("|") === "How much is too much?|Why does it build up now?", `the choice is not from the lines written: ${JSON.stringify(await choices.allInnerTexts())}`);
    check(!(await stepMenuItems(page)).includes("Use a routine for this step…"), "a choice offers a routine to answer it");
    const box = await stepMenu(page, "Work it step by step");
    check(box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, `"Work it step by step" is not on the screen: ${JSON.stringify(box)}`);
    await page.locator(".pipe .pipe__now").waitFor({ state: "visible", timeout: 8000 });
    check((await page.locator(".pipe .pipe__now").innerText()).includes("Say for each question what else its answer would settle"), `the breakdown is not running: ${await page.locator(".pipe .pipe__now").innerText()}`);
    // Walk away inside the breakdown: both threads are on Home, each with an ending.
    await goHome(page);
    check((await pickUp(page)).length === 2, `expected two Pick up rows, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
    await goHome(page);
    await tap(page, page.locator('section[aria-label="Pick up"] li .home-loops__row').first());
    await page.waitForTimeout(800);
    if (await view.locator(".pipe__call").count()) await tap(page, view.getByRole("button", { name: "Continue it" }));
    await page.locator(".pipe .pipe__now textarea").waitFor({ state: "visible", timeout: 8000 });
    await view.locator("textarea").fill("The second settles the first.");
    await tap(page, view.getByRole("button", { name: "Next" }));
    // The breakdown ends on the same choice, from the same lines.
    check((await choices.allInnerTexts()).join("|") === "How much is too much?|Why does it build up now?", `the breakdown does not end on the same choice: ${JSON.stringify(await choices.allInnerTexts())}`);
    await tap(page, choices.nth(1));
    await tap(page, view.getByRole("button", { name: "Resolve" }));
    await page.waitForTimeout(800);
    await view.waitFor({ state: "visible", timeout: 8000 });
    // Back in the routine, the step holds what the breakdown gave, chosen, for the person to pass.
    check((await view.locator(".pipe__now .pipe__choice--on").allInnerTexts()).join() === "Why does it build up now?", `the step does not hold what its breakdown gave: ${JSON.stringify(await view.locator(".pipe__now .pipe__choice--on").allInnerTexts())}`);
    await tap(page, view.getByRole("button", { name: "Next" }));
    check((await view.locator(".pipe__now").innerText()).includes("Say what its answer will be used for"), "the routine did not go on from the choice");
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Miguel, 2026-12-05: "Let a step call any library routine, not just the four moves". The list is in the step.
  "a step calls a routine from the library, picked from a list in the step; closing the list starts nothing, and left halfway it can be ended from Home": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Library call check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("Overload is what holds me back most.");
    await tap(page, page.getByTitle(/^Reflect/));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    await tap(page, page.locator(".thinkpad-mini-picker").getByRole("button", { name: "Doubt", exact: true }));
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    await view.locator("textarea").fill("Too much on is the cause.");
    await tap(page, view.getByRole("button", { name: "Next" }));
    // Open the list from ⋯ and close it: nothing was started.
    const box = await stepMenu(page, "Use a routine for this step…");
    check(box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, `"Use a routine for this step…" is not on the screen: ${JSON.stringify(box)}`);
    const pick = view.locator(".pipe__pick");
    await pick.waitFor({ state: "visible", timeout: 8000 });
    const names = await pick.locator(".pipe__routine-name").allInnerTexts();
    for (const name of ["Find the weak spots", "Argue the other side", "Clarify the problem"]) check(names.includes(name), `"${name}" is not offered to a step: ${JSON.stringify(names)}`);
    // Work beyond writing (a wait, a call, a branch) is not a step's to call.
    for (const name of ["Read it", "Make something", "Call it done", "Keep the draft as it stands"]) check(!names.includes(name), `"${name}" is offered to a step`);
    await tap(page, pick.getByRole("button", { name: "Close", exact: true }));
    check(!(await pick.count()), "Close left the list of routines open");
    check(await view.locator("textarea").count() === 1 && !(await view.locator(".pipe__call").count()), "closing the list started a call");
    await goHome(page);
    check((await pickUp(page)).length === 1, `closing the list left more than the routine's own row: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator('section[aria-label="Pick up"] li .home-loops__row').first());
    await view.waitFor({ state: "visible", timeout: 8000 });
    // Open it again, narrow it, and start one with a tap.
    await stepMenu(page, "Use a routine for this step…");
    await pick.locator("input").fill("weak");
    check((await pick.locator(".pipe__routine-name").allInnerTexts()).join() === "Find the weak spots", `typing did not narrow the list: ${JSON.stringify(await pick.locator(".pipe__routine-name").allInnerTexts())}`);
    const row = pick.getByRole("button", { name: /Find the weak spots/ });
    const rowBox = await row.boundingBox();
    check(rowBox && rowBox.x >= 0 && rowBox.x + rowBox.width <= 390 && rowBox.height >= 44, `the routine's row is off the screen or too small to tap: ${JSON.stringify(rowBox)}`);
    await tap(page, row);
    await page.locator(".pipe .pipe__now").waitFor({ state: "visible", timeout: 8000 });
    const now = await page.locator(".pipe .pipe__now").innerText();
    check(now.includes("Suppose it is months on"), `the routine called is not running in the thread opened: ${now}`);
    check(!/[{}·]/.test(now), `the called routine shows its notation: ${now}`);
    const top = await page.locator(".pipe .pipe__given").innerText();
    check(top.includes("Too much on is the cause."), `the called routine does not start from what the step works on: ${top}`);
    // Walk away with it open: the routine's thread and the one it called are both on Home, each with an ending.
    await goHome(page);
    check((await pickUp(page)).length === 2, `expected two Pick up rows, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
  },

  // Miguel, 2026-12-06: a + beside the line being written runs any routine that is writing only, at that point. It
  // opens as a thread; Resolve writes its output as a new paragraph after the one the + was beside. A selected passage
  // gets the same list. Closing the list starts nothing; left halfway, it can be ended from Home and found after a reload.
  "a routine run at a point from the + while writing: closing the list starts nothing, left halfway it ends from Home, and resolved it lands after its paragraph": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Insert check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    await page.keyboard.type("My sleep has been bad for weeks.");
    await page.keyboard.press("Enter");
    await page.keyboard.type("I stay up late on my phone.");
    await tap(page, page.locator(".ProseMirror p").first());
    const plus = page.getByRole("button", { name: "Run a routine here" });
    const box = await plus.boundingBox();
    check(box && box.x >= 0 && box.x + box.width <= 390 && box.width >= 36, `the + is not on the screen: ${JSON.stringify(box)}`);
    // Open the list and close it: nothing was started.
    await tap(page, plus);
    const sheet = page.locator(".routine-sheet");
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    const names = await sheet.locator(".routine-sheet__name").allInnerTexts();
    for (const name of ["Clarify the problem", "Find the weak spots"]) check(names.includes(name), `"${name}" is not offered at the +: ${JSON.stringify(names)}`);
    for (const name of ["Read it", "Make something"]) check(!names.includes(name), `"${name}" (work beyond writing) is offered at the +`);
    await tap(page, sheet.getByRole("button", { name: "Close", exact: true }));
    await page.waitForTimeout(400);
    check(!(await sheet.isVisible().catch(() => false)), "Close left the list of routines open");
    await goHome(page);
    check((await pickUp(page)).length === 0, `closing the list started something: ${JSON.stringify(await pickUp(page))}`);
    // Start one and walk away halfway.
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.getByText("Insert check").first());
    await tap(page, page.locator(".ProseMirror p").first());
    await tap(page, page.getByRole("button", { name: "Run a routine here" }));
    await sheet.locator("input").fill("clarify");
    await tap(page, sheet.locator(".routine-sheet__row").first());
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    const now = await view.locator(".pipe__now").innerText();
    check(/Write what this works on/.test(now), `a routine run at a point does not first ask for what it works on: ${now}`);
    await view.locator("textarea").fill("Bad sleep for weeks");
    await tap(page, view.getByRole("button", { name: "Next" }));
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the routine's thread on Pick up, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
    // After a reload it is found again from Home, and finished it lands after the paragraph the + was beside.
    await page.reload();
    await goHome(page);
    await tap(page, page.locator('section[aria-label="Pick up"] li .home-loops__row').first());
    await view.waitFor({ state: "visible", timeout: 8000 });
    for (let i = 0; i < 12; i++) {
      const next = view.getByRole("button", { name: /^(Next|Resolve)$/ });
      if (!(await view.locator("textarea").count()) || !(await next.count())) break;
      await view.locator("textarea").first().fill(`Answer ${i + 2}`);
      const name = (await next.innerText()).trim();
      await tap(page, next);
      if (name === "Resolve") break;
    }
    await page.waitForTimeout(800);
    const paras = await page.locator(".ProseMirror p").allInnerTexts();
    check(paras.length === 3 && paras[0].startsWith("My sleep") && paras[2].startsWith("I stay up") && /^Answer/.test(paras[1]), `the result did not land after its paragraph: ${JSON.stringify(paras)}`);
    await goHome(page);
    check((await pickUp(page)).length === 0, `a resolved routine is still on Pick up: ${JSON.stringify(await pickUp(page))}`);
  },

  "any routine on a selected passage: the list opens from the passage, closing it starts nothing, and a routine started there ends from Home": async (page) => {
    await padInReflect(page, ["Overload is what holds me back most."]);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    const open = page.locator(".thinkpad-mini-picker").getByRole("button", { name: "A routine…", exact: true });
    const box = await open.boundingBox();
    check(box && box.x >= 0 && box.x + box.width <= 390, `"A routine…" is not on the screen at a passage: ${JSON.stringify(box)}`);
    await tap(page, open);
    const sheet = page.locator(".routine-sheet");
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, sheet.getByRole("button", { name: "Close", exact: true }));
    await goHome(page);
    check((await pickUp(page)).length === 0, `closing the list started something: ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.getByText("Leave-halfway check").first());
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    await tap(page, page.locator(".thinkpad-mini-picker").getByRole("button", { name: "A routine…", exact: true }));
    await sheet.locator("input").fill("weak");
    await tap(page, sheet.locator(".routine-sheet__row").first());
    const view = page.locator(".pipe");
    await view.waitFor({ state: "visible", timeout: 8000 });
    const top = await view.locator(".pipe__given").innerText();
    check(top.includes("Overload"), `the routine does not start from the passage: ${top}`);
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one Pick up row, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
  },

  // Queue close-out-moves (Miguel: "if I accidentally create a doubt thread, 'set aside' doesn't actually get rid of
  // it"): a move with writing in it is removed from inside its thread or from its card, with Undo; set aside, its card
  // folds into a group where Bring back is.
  "a move made by accident is removed with Undo from its thread or its card, and one set aside folds away and comes back": async (page) => {
    await padInReflect(page, ["Overload is what holds me back most."]);
    // Queue footer-phase-chips: the Reflect · Draft · Write bar is rectangular like the footer, its controls apart.
    const pill = await page.locator(".phase-pill").evaluate((el) => {
      const cs = getComputedStyle(el);
      const kids = [...el.querySelectorAll(":scope > button, :scope > span:not(.phase-pill__sep), :scope > div")].map((k) => k.getBoundingClientRect());
      const gaps = kids.slice(1).map((r, i) => r.left - kids[i].right);
      return { radius: parseFloat(cs.borderTopLeftRadius), minGap: Math.min(...gaps) };
    });
    check(pill.radius <= 8 && pill.minGap >= 6, `the footer bar is still a pill or cramped: ${JSON.stringify(pill)}`);
    const makeDoubt = async () => {
      await tap(page, page.locator(".ProseMirror p"), { at: "start" });
      await tap(page, page.locator(".thinkpad-mini-picker").getByRole("button", { name: "Doubt", exact: true }));
      await page.locator(".pipe").waitFor({ state: "visible", timeout: 8000 });
    };
    // From inside the thread: ⋯ → Remove this thread. The routine wrote its steps in as it opened.
    await makeDoubt();
    await tap(page, page.getByRole("button", { name: "More for this thread" }));
    const removeItem = page.locator(".v-overlay--active .v-list-item", { hasText: "Remove this thread" });
    const box = await removeItem.boundingBox();
    check(box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, `"Remove this thread" is not on the screen: ${JSON.stringify(box)}`);
    await tap(page, removeItem);
    const notice = page.locator(".v-snackbar", { hasText: "Move removed" });
    await notice.waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator(".pipe").count()), "removing the thread left it on the screen");
    // A reload while Undo is offered keeps the move: nothing is lost.
    await goHome(page);
    check((await pickUp(page)).length === 1, `a reload during the Undo window lost the move: ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
    // Leaving the page from inside the app ends the Undo window: the removal goes through.
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.getByText("Leave-halfway check").first());
    await page.waitForTimeout(600);
    check(await page.locator(".thinkpad-bar-action", { hasText: "1 open" }).count() === 1, "the move kept by the reload is not counted on the pad");
    await tap(page, page.locator(".thinkpad-bar-action", { hasText: /open|Moves/ }));
    await page.locator(".move-sheet .move-card").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.locator(".move-sheet .move-card").getByRole("button", { name: "Remove", exact: true }));
    await notice.waitFor({ state: "visible", timeout: 8000 });
    await page.evaluate(() => document.querySelector("#app").__vue_app__.config.globalProperties.$router.push("/"));
    await page.locator(".v-card").first().waitFor({ state: "visible", timeout: 8000 });
    await page.waitForTimeout(600);
    check((await pickUp(page)).length === 0, `a move removed and left is still on Home: ${JSON.stringify(await pickUp(page))}`);

    // From its card, on the page: Remove, Undo, then Remove and let it go.
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.getByText("Leave-halfway check").first());
    await page.waitForTimeout(600);
    if (!(await page.locator(".thinkpad-bar-action", { hasText: /open|Moves/ }).count())) {
      await makeDoubt();
      await tap(page, page.getByRole("button", { name: "Back" }));
      await page.waitForTimeout(600);
    }
    const sheetCard = page.locator(".move-sheet .move-card");
    await tap(page, page.locator(".thinkpad-bar-action", { hasText: /open|Moves/ }));
    await sheetCard.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, sheetCard.getByRole("button", { name: "Remove", exact: true }));
    await notice.waitFor({ state: "visible", timeout: 8000 });
    check((await notice.innerText()).includes("with what was written in it"), "the notice does not say the move had writing");
    await tap(page, notice.getByRole("button", { name: "Undo" }));
    await page.waitForTimeout(400);
    await tap(page, page.locator(".thinkpad-bar-action", { hasText: /open|Moves/ }));
    await sheetCard.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, sheetCard.getByRole("button", { name: "Remove", exact: true }));
    await notice.waitFor({ state: "hidden", timeout: 9000 });
    check(!(await page.locator(".thinkpad-bar-action", { hasText: /open|Moves/ }).count()), "the move is still listed after its removal went through");
    await goHome(page);
    check((await pickUp(page)).length === 0, `a removed move is still on Home: ${JSON.stringify(await pickUp(page))}`);

    // Set aside from its card: it folds into "Set aside (1)", and Bring back returns it.
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.getByText("Leave-halfway check").first());
    await page.waitForTimeout(600);
    await makeDoubt();
    await tap(page, page.getByRole("button", { name: "Back" }));
    await page.waitForTimeout(600);
    await tap(page, page.locator(".thinkpad-bar-action", { hasText: /open|Moves/ }));
    await sheetCard.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, sheetCard.getByRole("button", { name: "Set aside", exact: true }));
    await page.waitForTimeout(400);
    const group = page.locator(".move-sheet .aside-group");
    await group.waitFor({ state: "visible", timeout: 8000 });
    check(!(await sheetCard.count()), "the set-aside move is still a card");
    check((await group.innerText()).includes("Set aside (1)"), `the group does not count the move: ${await group.innerText()}`);
    const head = group.getByRole("button", { name: /Set aside \(1\)/ });
    if ((await head.getAttribute("aria-expanded")) !== "true") await tap(page, head);
    await tap(page, group.getByRole("button", { name: "Bring back" }));
    await sheetCard.waitFor({ state: "visible", timeout: 8000 });
    // Walk away with it open: Home lists it, with an ending.
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the move brought back on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
  },

  // Queue hide-grain-selector-desktop (Miguel: "The selector that appears on mobile for word, phrase, and sentence
  // does not work on desktop. Let's hide it from desktop view."): at desktop width a click on a paragraph offers the
  // moves without the Word / Phrase / Sentence lens; on a phone the lens is still there.
  "the word / phrase / sentence lens shows on a phone and not at desktop width, where the moves are still offered": async (page) => {
    await padInReflect(page, ["Overload is what holds me back most. It builds up on Mondays."]);
    await tap(page, page.locator(".ProseMirror p"), { at: "start" });
    const picker = page.locator(".thinkpad-mini-picker");
    await picker.waitFor({ state: "visible", timeout: 8000 });
    check(await picker.locator(".thinkpad-pick-lens").count() === 1, "the lens is missing on a phone");
    await tap(page, picker.getByRole("button", { name: "Dismiss", exact: true }));
    await picker.waitFor({ state: "hidden", timeout: 8000 });
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.waitForTimeout(600);
    await page.locator(".ProseMirror p").click({ position: { x: 6, y: 8 } });
    await picker.waitFor({ state: "visible", timeout: 8000 });
    check(await picker.getByRole("button", { name: "Doubt", exact: true }).count() === 1, "the moves are not offered at desktop width");
    check(!(await picker.locator(".thinkpad-pick-lens").count()), "the lens still shows at desktop width");
    await page.setViewportSize({ width: 390, height: 844 });
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 56: a move on a few words inside a paragraph, then walk away.
  "a question on a few words of a paragraph can be ended from Home": async (page) => {
    await padWithThread(page, { write: "" });
    await tap(page, page.getByRole("button", { name: "Back" }));
    await page.waitForTimeout(600);
    const para = page.locator(".ProseMirror p").first();
    await tap(page, para, { at: "start" }); // the first sentence
    await tap(page, para, { at: "start" }); // narrow to the first word
    await page.locator(".thinkpad-pick").first().waitFor({ state: "visible", timeout: 8000 });
    const picked = (await page.locator(".thinkpad-pick").allInnerTexts()).join(" ").trim();
    check(picked && picked.split(/\s+/).length <= 2, `expected one word picked, saw "${picked}"`);
    await tap(page, page.getByRole("button", { name: "Doubt" }));
    await goHome(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 82: Synthesize selects paragraphs in the document itself. ✕ makes nothing.
  "selecting paragraphs in place ends by ✕ and leaves nothing waiting": async (page) => {
    await padInReflect(page, ["Overload matters most.", "Sleep eight hours.", "Volume drives growth."]);
    await tap(page, page.getByRole("button", { name: "Select paragraphs" }));
    await page.locator(".thinkpad-sel__circle").first().waitFor({ state: "visible", timeout: 8000 });
    check(await page.locator(".thinkpad-sel__circle").count() === 3, "not every paragraph has a circle to select it");
    const wider = await page.evaluate(() => [...document.querySelectorAll(".ProseMirror, .ProseMirror p")]
      .some((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > document.querySelector(".ProseMirror").getBoundingClientRect().right + 1));
    check(!wider, "selecting makes the document wider than the screen, so it scrolls sideways");
    await tap(page, page.locator(".ProseMirror p", { hasText: "Overload" }));
    check(await page.getByRole("toolbar", { name: "1 selected" }).count() === 1, "the bar does not count the selected paragraph");
    await tap(page, page.getByRole("button", { name: "Stop selecting" }));
    check(await page.locator(".thinkpad-sel__circle").count() === 0, "the circles stay after ✕");
    check(await page.locator(".thinkpad-synth").count() === 0, "✕ made a synthesis");
    // Or from a paragraph's own menu: it comes selected.
    await tap(page, page.locator(".ProseMirror p", { hasText: "Volume" }).getByText("Volume"));
    await tap(page, page.getByRole("button", { name: "More for this passage" }));
    await tap(page, page.getByText("Select paragraphs"));
    check(await page.getByRole("toolbar", { name: "1 selected" }).count() === 1, "Select paragraphs did not start with that paragraph selected");
    await tap(page, page.getByRole("button", { name: "Stop selecting" }));
    await goHome(page);
    check((await pickUp(page)).length === 0, "a cancelled selection is listed on Home");
  },

  // Revision 82: a synthesis left half-written stays where it is, in progress. It has
  // no Home row; Next Draft asks about it; Set aside (with Undo) ends it.
  "a synthesis left half-written stays in progress in place, Next Draft asks about it, and Set aside ends it": async (page) => {
    await padInReflect(page, ["Overload matters most.", "Sleep eight hours.", "Volume drives growth.", "Bad knee.", "Eat more protein."]);
    const select = async (...words) => {
      await tap(page, page.getByRole("button", { name: "Select paragraphs" }));
      for (const w of words) await tap(page, page.locator(".ProseMirror p", { hasText: w }));
      await tap(page, page.getByRole("button", { name: "Next", exact: true }));
      await tap(page, page.locator(".selbar").getByRole("button", { name: "Synthesize" }));
      await page.locator(".thinkpad-synth__input").waitFor({ state: "visible", timeout: 8000 });
    };
    await select("Overload", "Volume");
    await tap(page, page.locator(".thinkpad-synth__input"));
    await page.keyboard.type("Half an idea");
    await page.waitForTimeout(700);
    await goHome(page);
    check((await pickUp(page)).length === 0, "a synthesis in progress has a Home row");
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.getByText("Leave-halfway check").first());
    const row = page.locator(".thinkpad-synth--open");
    await row.waitFor({ state: "visible", timeout: 8000 });
    check((await row.innerText()).includes("Half an idea"), "the half-written idea was not kept in place");
    check(await page.locator(".ProseMirror p", { hasText: "Overload" }).isHidden(), "the picks still show beside the synthesis in progress");
    // A second synthesis, inserted: Next Draft now asks about the open one.
    // Sleep sits between the picks: it follows the group, so it cannot be picked again.
    await tap(page, page.getByRole("button", { name: "Select paragraphs" }));
    check(await page.locator("p.thinkpad-sel--busy", { hasText: "Sleep" }).count() === 1, "a paragraph inside a synthesis in progress can be picked again");
    await tap(page, page.getByRole("button", { name: "Stop selecting" }));
    await select("Bad knee", "protein");
    await page.keyboard.type("Recovery.");
    await page.waitForTimeout(600);
    await tap(page, page.getByRole("button", { name: "Insert" }));
    await page.locator(".thinkpad-synth--staged").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.locator(".phase-pill__reveal"));
    await page.getByText("Continue with 1 open item?").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Go back" }));
    check(await page.locator(".thinkpad-synth--staged").count() === 1, "Go back went on to the next draft");
    // Set aside the one in progress; Undo brings it back; set it aside again.
    await tap(page, page.locator(".thinkpad-synth--open"));
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check(await page.locator(".thinkpad-synth--open").count() === 0, "Set aside left the synthesis in progress");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await page.locator(".thinkpad-synth--open").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.locator(".thinkpad-synth--open"));
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check(await page.locator(".ProseMirror p", { hasText: "Overload" }).isVisible(), "a set-aside synthesis still hides its paragraphs");
    await tap(page, page.locator(".phase-pill__reveal"));
    check(await page.getByText(/open item/).count() === 0, "Next Draft asked with nothing open");
    await page.getByRole("button", { name: "Show the evidence (2)" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).length === 0, "something is left on Home");
  },

  // Queue 20261206-connect-as-insertion: Connect is chosen after selecting, inserts one paragraph after the first pick
  // without moving any, waits for the next draft with Undo, then marks the picks ↔. Backed out of, nothing is made.
  "Connect writes one paragraph after the first pick, moves nothing, and backed out of makes nothing": async (page) => {
    await padInReflect(page, ["Overload matters most.", "Sleep eight hours.", "Volume drives growth."]);
    const paras = async () => (await page.locator(".ProseMirror p:visible").allInnerTexts()).map((t) => t.trim());
    const before = await paras();
    // Backing out: choose, then ✕ back to selecting, ✕ again: nothing made.
    await tap(page, page.getByRole("button", { name: "Select paragraphs" }));
    await tap(page, page.locator(".ProseMirror p", { hasText: "Overload" }));
    await tap(page, page.locator(".ProseMirror p", { hasText: "Volume" }));
    await tap(page, page.getByRole("button", { name: "Next", exact: true }));
    await tap(page, page.getByRole("button", { name: "Back to selecting" }));
    await page.getByRole("button", { name: "Next", exact: true }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Stop selecting" }));
    check(!(await page.locator(".selbar").count()), "selecting did not end");
    // Connect: the box stands after the first pick; the picks stay in view.
    await tap(page, page.getByRole("button", { name: "Select paragraphs" }));
    await tap(page, page.locator(".ProseMirror p", { hasText: "Overload" }));
    await tap(page, page.locator(".ProseMirror p", { hasText: "Volume" }));
    await tap(page, page.getByRole("button", { name: "Next", exact: true }));
    await tap(page, page.locator(".selbar").getByRole("button", { name: "Connect" }));
    const box = page.locator(".thinkpad-synth__input");
    await box.waitFor({ state: "visible", timeout: 8000 });
    check(await page.locator(".ProseMirror p", { hasText: "Volume" }).isVisible(), "Connect hid a pick");
    const order = await page.evaluate(() => {
      const first = [...document.querySelectorAll(".ProseMirror p")].find((p) => p.textContent.includes("Overload"));
      const b = document.querySelector(".thinkpad-synth--compose");
      return !!(first && b && first.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    check(order, "the connection is not written after the first pick");
    await page.keyboard.type("Both assume I recover.");
    await page.waitForTimeout(600);
    await tap(page, page.getByRole("button", { name: "Insert" }));
    await page.locator(".thinkpad-synth--staged").waitFor({ state: "visible", timeout: 8000 });
    // Undo takes it back to writing; Insert again.
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await page.locator(".thinkpad-synth__input").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Insert" }));
    await page.locator(".thinkpad-synth--staged").waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "connect-staged");
    // The next draft takes it in: one new paragraph after the first pick, the rest as they were, each pick marked ↔.
    await tap(page, page.locator(".phase-pill__reveal"));
    await page.getByRole("button", { name: "Connects 2 paragraphs. Show them" }).waitFor({ state: "visible", timeout: 8000 });
    const after = (await paras()).map((t) => t.replace(/^↔ \d+\s*/, ""));
    check(JSON.stringify(after) === JSON.stringify([before[0], "Both assume I recover.", ...before.slice(1)]), `the draft reads ${JSON.stringify(after)}`);
    check(await page.locator("p.thinkpad-linked").count() === 2, "the picks are not marked ↔");
    await shot(page, "connect-marks");
    await tap(page, page.getByRole("button", { name: "Connects 2 paragraphs. Show them" }));
    await page.locator(".thinkpad-link__picks").waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "connect-landed");
    await goHome(page);
    check((await pickUp(page)).length === 0, "something is left on Home");
  },

  // Revision 81: a synthesis gathers its evidence under the idea, folded in Reflect.
  // Ending it: Ungroup (Undo puts it back); an edit while writing keeps the group.
  "a synthesis keeps its evidence folded under the idea, and Ungroup with Undo ends and restores it": async (page) => {
    await padInReflect(page, ["Overload matters most.", "Sleep eight hours.", "Volume drives growth."]);
    await tap(page, page.getByRole("button", { name: "Select paragraphs" }));
    await tap(page, page.locator(".ProseMirror p", { hasText: "Overload" }));
    await tap(page, page.locator(".ProseMirror p", { hasText: "Volume" }));
    await tap(page, page.getByRole("button", { name: "Next", exact: true }));
    await tap(page, page.locator(".selbar").getByRole("button", { name: "Synthesize" }));
    await page.locator(".thinkpad-synth__input").waitFor({ state: "visible", timeout: 8000 });
    await page.keyboard.type("Train volume up.");
    await page.waitForTimeout(600);
    await tap(page, page.getByRole("button", { name: "Insert" }));
    // Inserted in Reflect: shown where it lands, picks folded; Undo takes it back to the box.
    await page.locator(".thinkpad-synth--staged").waitFor({ state: "visible", timeout: 8000 });
    const shown = (await page.locator(".ProseMirror > p:visible").allInnerTexts()).map((t) => t.trim());
    check(JSON.stringify(shown) === JSON.stringify(["Sleep eight hours."]), `the picks still show beside the inserted idea: ${shown}`);
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await page.locator(".thinkpad-synth__input").waitFor({ state: "visible", timeout: 8000 });
    check((await page.locator(".thinkpad-synth__input").inputValue()) === "Train volume up.", "Undo lost the idea");
    await tap(page, page.getByRole("button", { name: "Insert" }));
    await tap(page, page.locator(".phase-pill__reveal"));
    const visible = async () => (await page.locator(".ProseMirror > p:visible").allInnerTexts()).map((t) => t.replace(/^[▸▾]\s*\d*/, "").trim());
    check(JSON.stringify(await visible()) === JSON.stringify(["Train volume up.", "Sleep eight hours."]), `evidence not folded under the idea: ${await visible()}`);
    await tap(page, page.getByRole("button", { name: "Show the evidence (2)" }));
    check((await visible()).length === 4, "the evidence did not open");
    // An edit while writing keeps the group.
    await tap(page, page.getByRole("button", { name: /Write/ }).last());
    await page.waitForTimeout(600);
    check(await page.locator("p.thinkpad-evidence").count() === 2, "writing does not show the evidence indented");
    await tap(page, page.locator(".ProseMirror p").first());
    await page.keyboard.press("End");
    await page.keyboard.type(" Weekly.");
    await page.waitForTimeout(900);
    await tap(page, page.getByTitle(/^Reflect/));
    // Still grouped (it stays open as it was left).
    await page.getByRole("button", { name: "Fold the evidence" }).waitFor({ state: "visible", timeout: 8000 });
    // Ungroup from the idea's own menu; Undo brings the group back.
    await tap(page, page.locator(".ProseMirror p").first().getByText("Weekly."));
    await tap(page, page.getByRole("button", { name: "More for this passage" }));
    await tap(page, page.getByText("Ungroup evidence"));
    check(await page.locator(".thinkpad-fold").count() === 0, "Ungroup left a fold");
    check((await visible()).length === 4, "Ungroup lost a paragraph");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check(await page.locator(".thinkpad-fold").count() === 1, "Undo did not bring the group back");
    await goHome(page);
    check((await pickUp(page)).length === 0, "a resolved synthesis is still listed on Home");
  },

  // Revision 82: while writing, Select picks paragraphs to move together; ✕ ends it and writing goes on.
  "selecting paragraphs while writing moves them, and ✕ goes back to writing": async (page) => {
    await page.goto(`${BASE}/thinkpad`);
    await tap(page, page.locator(".thinkpad-new-fab"));
    await page.locator(".thinkpad-new-dialog textarea").first().fill("Leave-halfway check");
    await tap(page, page.getByRole("button", { name: "Create" }));
    await tap(page, page.locator(".ProseMirror"));
    for (const [i, p] of ["Alpha.", "Beta.", "Gamma."].entries()) {
      if (i) await page.keyboard.press("Enter");
      await page.keyboard.type(p);
    }
    await page.waitForTimeout(800);
    await tap(page, page.getByText("Select", { exact: true }));
    await tap(page, page.locator(".ProseMirror p", { hasText: "Gamma" }));
    await tap(page, page.getByRole("button", { name: "Move up" }));
    await tap(page, page.getByRole("button", { name: "Move up" }));
    const order = (await page.locator(".ProseMirror > p").allInnerTexts()).map((t) => t.trim());
    check(JSON.stringify(order) === JSON.stringify(["Gamma.", "Alpha.", "Beta."]), `Move up did not move the paragraph: ${order}`);
    check(await page.getByRole("button", { name: "Move up" }).isDisabled(), "Move up is still offered at the top");
    await tap(page, page.getByRole("button", { name: "Stop selecting" }));
    check(await page.locator(".thinkpad-sel__circle").count() === 0, "the circles stay after ✕");
    await tap(page, page.locator(".ProseMirror p", { hasText: "Beta" }));
    await page.keyboard.press("End");
    await page.keyboard.type(" More.");
    await page.waitForTimeout(800);
    check((await page.locator(".ProseMirror").innerText()).includes("Beta. More."), "writing does not go on after selecting");
    await goHome(page);
    check((await pickUp(page)).length === 0, "selecting left something on Home");
  },

  "a thread can be set aside from inside it": async (page) => {
    await padWithThread(page);
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check((await page.locator(".drill-bar").count()) === 0, "still inside the thread after Set aside");
    await goHome(page);
    check((await pickUp(page)).length === 0, "the thread is still listed on Home");
  },

  '"Focus on this" then "Not now" leaves nothing waiting': async (page) => {
    await padWithThread(page);
    await focusOnThis(page);
    await tap(page, page.getByRole("button", { name: "Not now" }));
    await goHome(page);
    const rows = await pickUp(page);
    check(!rows.some((r) => /Waiting on/.test(r)), `a request is still waiting: ${JSON.stringify(rows)}`);
  },

  '"Focus on this" then walking away can be stopped from Home': async (page) => {
    await padWithThread(page);
    await focusOnThis(page);
    await page.getByRole("button", { name: "Start focus" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Waiting on Focus/.test(r)), "expected a Waiting on Focus row");
    await tap(page, page.getByRole("button", { name: "Stop waiting" }));
    check(!(await pickUp(page)).some((r) => /Waiting on/.test(r)), "still waiting after Stop waiting");
  },

  "a started focus request opens its context, and ending it clears the wait": async (page) => {
    await padWithThread(page);
    await focusOnThis(page);
    await tap(page, page.getByRole("button", { name: "Start focus" }));
    await goHome(page);
    await tap(page, page.locator(".home-loops__row", { hasText: "Waiting on Focus" }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).some((r) => /Waiting on|Continue|Running/.test(r)), `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  "a context started in Focus can be stepped off and ended": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Ship the release");
    await field.press("Enter");
    await page.locator('[aria-label="End run"]').waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.locator(".session-runner__bar-back"));
    check((await page.locator('[aria-label="End run"]').count()) === 0, "could not step off the run");
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 56: Decompose opens in the card; typed lines left behind change nothing.
  "Decompose started in the card and walked away from leaves the step as it was": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Clear the garage");
    await field.press("Enter");
    await cardMove(page, "Break down");
    await smallerSteps(page).fill("Sort the boxes");
    check(/Sort the boxes/.test(await smallerSteps(page).innerText()), "the typed step is not shown");
    await tap(page, page.getByRole("button", { name: "Cancel break down" }));
    check(!(await page.locator(".break-down").count()), "Decompose did not close");
    // The phone's Back closes it from the card as well (Revision 115).
    await cardMove(page, "Break down");
    await smallerSteps(page).waitFor({ state: "visible", timeout: 8000 });
    await page.goBack();
    await page.locator(".break-down").waitFor({ state: "detached", timeout: 8000 });
    await page.locator(".srun-focus", { hasText: "Clear the garage" }).waitFor({ state: "visible", timeout: 8000 });
    await cardMove(page, "Break down");
    await smallerSteps(page).fill("Sweep");
    await goHome(page);
    check((await pickUp(page)).some((r) => /Clear the garage/.test(r)), `expected the run, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Clear the garage" }));
    await page.locator(".srun-focus", { hasText: "Clear the garage" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator(".break-down").count()), "Decompose is still open after coming back");
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 103: finishing the last smaller step goes back to the step broken down; the run ends only when it is done.
  "the last smaller step of a focus broken down goes back to the focus; walked away from it is on Home, and Done with it ends the run": async (page) => {
    await newFocus(page, "Paint the fence");
    await cardMove(page, "Break down");
    await smallerSteps(page).fill(["Sand it", "Paint it"].join("\n"));
    await tap(page, page.getByRole("button", { name: "Start the first smaller step" }));
    const button = page.locator(".srun-resolve");
    await page.locator(".srun-focus", { hasText: "Sand it" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, button);
    await page.locator(".srun-focus", { hasText: "Paint it" }).waitFor({ state: "visible", timeout: 8000 });
    check(/^\s*Next\s*$/.test(await button.first().innerText()), `the last smaller step says ${await button.first().innerText()}, not Next`);
    await shot(page, "last-smaller-step");
    await tap(page, button);
    await page.locator(".srun-resolve", { hasText: "Done with Paint the fence" }).waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "done-with-focus");
    check((await page.locator('[aria-label="End run"]').count()) > 0, "the run ended on its last smaller step");
    // Walked away and reloaded: still listed, and back on the focus with Done with it.
    await goHome(page);
    check((await pickUp(page)).some((r) => /Paint the fence/.test(r)), `expected the run, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await tap(page, page.locator(".home-loops__row", { hasText: "Paint the fence" }));
    await tap(page, page.locator(".srun-resolve", { hasText: "Done with Paint the fence" }));
    await goHome(page);
    check(!(await pickUp(page)).some((r) => /Paint the fence/.test(r)), "Done with the focus did not end the run");
    await assertEveryRowCanBeEnded(page);
  },

  // Break down written as a routine (Revision 100's lines in Focus): a For every in place, done, and one walked away from.
  "Break down written with a For every runs each item, and one walked away from leaves the step as it was": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Test the release");
    await field.press("Enter");
    // Started, then walked away from halfway through a For every.
    await cardMove(page, "Break down");
    const line = smallerSteps(page);
    await line.fill(["List the {tests}", "For every test:"].join("\n"));
    await goHome(page);
    await tap(page, page.locator(".home-loops__row", { hasText: "Test the release" }));
    await page.locator(".srun-focus", { hasText: "Test the release" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator(".break-down").count()), "Break down is still open after coming back");
    // Done: the lines become a list step and a For every over it; a For every with nothing under it cannot start.
    await cardMove(page, "Break down");
    await line.fill(["List the {tests}", "For every test:"].join("\n"));
    await page.waitForTimeout(200);
    check(await page.getByRole("button", { name: "Start the first smaller step" }).isDisabled(), "a For every with nothing under it could start");
    // Enter after a For every indents under it; Out steps back.
    await line.press("End");
    await page.keyboard.press("ControlOrMeta+End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Run {test}");
    const third = await line.evaluate((el) => el.querySelectorAll(".cm-line")[2]?.textContent ?? "");
    check(/^\s+Run \{test\}/.test(third), `Enter after a For every did not indent under it (${JSON.stringify(third)})`);
    check(await page.locator(".break-down .cm-ms-used", { hasText: "test" }).count(), "the test is not read as a value");
    await tap(page, page.getByRole("button", { name: "Start the first smaller step" }));
    await page.locator(".srun-focus", { hasText: "List the tests" }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 124: Next item, in a loop inside a loop. Its sheet backed out of changes nothing; given, the inner loop goes
  // on to its next item with the outer one where it was; Undo takes the run back to the steps left; a reload forgets the sheet.
  "Next item in a For every inside a For every goes on to the next item, and its sheet backed out of changes nothing": async (page) => {
    await newFocus(page, "Read the book");
    /** The titles in the card's ⋯, read and closed again. */
    const moves = async () => {
      await tap(page, page.locator(".srun-note").getByRole("button", { name: "More for this step" }));
      const list = page.locator(".v-overlay--active .v-list");
      await list.waitFor({ state: "visible", timeout: 8000 });
      const titles = (await list.locator(".v-list-item-title").allInnerTexts()).map((t) => t.trim());
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return titles;
    };
    await cardMove(page, "Break down");
    await smallerSteps(page).fill(["List the {chapters}", "For every chapter:", "  List its {sections}", "  For every section:", "    Skim the {section}", "    Write its {note}"].join("\n"));
    await page.waitForTimeout(200);
    await tap(page, page.getByRole("button", { name: "Start the first smaller step" }));
    await page.locator(".srun-focus", { hasText: "List the chapters" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await moves()).some((t) => /^Next |^Finish this /.test(t)), "Next item is offered outside a For every");
    await page.getByLabel("chapters 1").fill("one");
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await page.locator(".srun-focus", { hasText: "List its sections" }).waitFor({ state: "visible", timeout: 8000 });
    await page.getByLabel("sections 1").fill("1.1");
    await page.getByLabel("sections 1").press("Enter");
    await page.getByLabel("sections 2").fill("1.2");
    await tap(page, page.getByRole("button", { name: /^Next$/ }));
    const focus = page.locator(".srun-focus");
    await page.locator(".srun-focus", { hasText: "Skim the 1.1" }).waitFor({ state: "visible", timeout: 8000 });
    // Started and backed out of: Cancel, and a reload with the sheet open, leave the run on the step it was on.
    check((await moves()).includes("Next section"), `the control does not name the inner item (${JSON.stringify(await moves())})`);
    await cardMove(page, "Next section");
    const sheet = page.getByRole("dialog").filter({ hasText: "Next section" });
    await sheet.getByLabel("note").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, sheet.getByRole("button", { name: "Cancel" }));
    check(!(await sheet.count()), "Cancel left the sheet open");
    check((await focus.innerText()).includes("Skim the 1.1"), "Cancel moved the run");
    await cardMove(page, "Next section");
    await sheet.getByLabel("note").fill("half a note");
    await page.reload();
    await page.locator(".srun-focus", { hasText: "Skim the 1.1" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await sheet.count()), "the sheet came back after a reload");
    // Done: what the section gives is typed, and the inner loop is on its next item; Undo goes back to the steps left.
    await cardMove(page, "Next section");
    await sheet.getByLabel("note").fill("n 1.1");
    await tap(page, sheet.getByRole("button", { name: "Go to the next section" }));
    await page.locator(".srun-focus", { hasText: "Skim the 1.2" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await page.locator(".srun-focus", { hasText: "Skim the 1.1" }).waitFor({ state: "visible", timeout: 8000 });
    await cardMove(page, "Next section");
    await sheet.getByLabel("note").fill("n 1.1");
    await tap(page, sheet.getByRole("button", { name: "Go to the next section" }));
    await page.locator(".srun-focus", { hasText: "Skim the 1.2" }).waitFor({ state: "visible", timeout: 8000 });
    // The last section: the control says so, and the press passes the inner loop (the only chapter's round with it).
    check((await moves()).includes("Finish this section"), `the last item is not named as the last (${JSON.stringify(await moves())})`);
    await tap(page, page.locator(".srun-note").getByRole("button", { name: "More for this step" }));
    const last = menuItem(page, "Finish this section");
    const box = await last.boundingBox();
    check(box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, `Next item is off the screen (${JSON.stringify(box)})`);
    await tap(page, last);
    const lastSheet = page.getByRole("dialog").filter({ hasText: "Finish this section" });
    await lastSheet.getByLabel("note").fill("n 1.2");
    await tap(page, lastSheet.getByRole("button", { name: "Finish this section" }));
    await page.locator(".srun-focus", { hasText: "Read the book" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await moves()).some((t) => /^Next |^Finish this /.test(t)), "Next item is still offered past the loops");
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 107: a routine written inside the breakdown ("To test a {feature}:") and run each round by its words;
  // a kept routine offered as a line, and the list closed with nothing added; one walked away from halfway.
  "Break down with a routine written inside it runs that routine each round, and one left halfway leaves the step as it was": async (page) => {
    await newRoutine(page, "Pack for the trip", ["Passport", "Charger"]);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Test the release");
    await field.press("Enter");
    const line = smallerSteps(page);
    // Walked away from halfway through the routine written inside it.
    await cardMove(page, "Break down");
    await line.fill(["To test a {feature}:", "  Open {feature}"].join("\n"));
    await goHome(page);
    await tap(page, page.locator(".home-loops__row", { hasText: "Test the release" }));
    await page.locator(".srun-focus", { hasText: "Test the release" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator(".break-down").count()), "Break down is still open after coming back");
    // A kept routine offered as a line: the list closed adds nothing; picked, it is put at the caret.
    await cardMove(page, "Break down");
    await line.fill("List the {tests}");
    await tap(page, page.getByRole("button", { name: "Run a routine here" }));
    const picker = page.getByRole("dialog", { name: "Run one of your routines" });
    await picker.getByText("Pack for the trip").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, picker.getByRole("button", { name: "Close" }));
    check((await line.innerText()).trim() === "List the {tests}", "closing the list put a line in");
    await tap(page, page.getByRole("button", { name: "Run a routine here" }));
    await tap(page, picker.getByRole("button", { name: "Pack for the trip" }));
    check(/List the \{tests\}\s*\n?\s*Pack for the trip/.test(await line.innerText()), `picking a routine did not put it in (${await line.innerText()})`);
    // Done: the routine is written, then run each round by its words.
    await line.fill(["List the {tests}", "To test a {feature}:", "  Open {feature}", "  Note the {result}", "For every test:", "  Test the {test}"].join("\n"));
    await page.waitForTimeout(200);
    check(await page.locator(".break-down .cm-ms-call", { hasText: "Test the" }).count(), "the line is not read as running the routine");
    await tap(page, page.getByRole("button", { name: "Start the first smaller step" }));
    await page.locator(".srun-focus", { hasText: "List the tests" }).waitFor({ state: "visible", timeout: 8000 });
    await page.getByLabel("tests 1").fill("login");
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await page.locator(".srun-focus", { hasText: "Test a feature" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Step in" }));
    await page.locator(".srun-focus", { hasText: "Open login" }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Queue 20261207-focus-expand-in-menu: Expand and Collapse sit in the card's corner, one tap each, not behind ⋯.
  "the step card expands and collapses from its corner, and expanded the run can still be ended": async (page) => {
    await newFocus(page, "Fix the gate");
    await tap(page, page.getByRole("button", { name: "Expand step" }));
    await page.getByRole("button", { name: "Collapse step" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator(".run-outline").count()), "the outline is still shown when expanded");
    await tap(page, page.getByRole("button", { name: "Collapse step" }));
    await page.locator(".run-outline").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Expand step" }));
    await goHome(page);
    check((await pickUp(page)).some((r) => /Fix the gate/.test(r)), `expected the run, saw ${JSON.stringify(await pickUp(page))}`);
    await assertEveryRowCanBeEnded(page);
  },

  "a focus that asked ThinkPad for steps stops waiting when its context is ended": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Plan the move");
    await field.press("Enter");
    await cardMove(page, "Break down");
    // (Queue 20261207-think-it-through-no-redirect: pressing a source keeps the box focused, so on a phone the keyboard
    // does not close under the tap and move the button away: one tap goes to ThinkPad.)
    for (const source of [".composer-sources__think", ".composer-sources__pick"]) {
      const box = await page.locator(source).first().boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      const kept = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
      await page.mouse.move(0, 0);
      await page.mouse.up();
      check(kept === "The smaller steps", `pressing ${source} took focus from the box (${kept})`);
    }
    await tap(page, page.locator(".composer-sources__think")); // think it through elsewhere
    await page.waitForURL(/thinkpad/, { timeout: 8000 });
    await page.waitForTimeout(1200);
    await goHome(page);
    check((await pickUp(page)).some((r) => /Waiting on ThinkPad/.test(r)), `expected a Waiting on ThinkPad row, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: /Running|Continue/ }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).some((r) => /Waiting on/.test(r)), `still waiting: ${JSON.stringify(await pickUp(page))}`);
  },

  // Runbook merge, slice 3: Focus is the run view on the runbook's engine.
  "a routine run started in Focus and walked away from is picked up from Home and ended there": async (page) => {
    await newRoutine(page, "Pack for the trip", ["Passport", "Charger"]);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.locator(".srun-focus", { hasText: "Passport" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await page.locator(".srun-focus", { hasText: "Charger" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Running: Charger/.test(r)), `expected the run on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    await tap(page, page.locator(".home-loops__row", { hasText: "Pack for the trip" }));
    await page.locator(".srun-focus", { hasText: "Charger" }).waitFor({ state: "visible", timeout: 8000 });
    // Paused at once (Revision 56), then a note added on its card, it is on the queue with it.
    await tap(page, page.getByRole("button", { name: "Pause" }));
    await tap(page, page.getByRole("button", { name: "Add a note" }));
    await page.getByLabel("What it waits on").fill("the shop opens");
    await page.waitForTimeout(500);
    await goHome(page);
    check((await pickUp(page)).some((r) => /Paused: the shop opens/.test(r)), `expected the paused run, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Pack for the trip" }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 94: a routine's log. Each finished run adds an entry of what the routine gives; an entry left halfway
  // is a run in Focus, ended from Home, and keeps what was given.
  // Routines' Library view: the routines that ship with the app, previewed and copied. A preview backed out of (Close, a
  // tap outside, a reload) copies nothing; Copy makes the routine the person's, with Undo; one already theirs offers
  // Open yours. Nothing here is listed on Home.
  "the library's routines are previewed and copied from Routines; a preview backed out of copies nothing": async (page) => {
    await page.goto(`${BASE}/workflows`);
    const lib = page.locator('section[aria-label="Library"]');
    await tap(page, page.getByRole("button", { name: "Library", exact: true }));
    await lib.waitFor({ state: "visible", timeout: 8000 });
    check(/view=library/.test(page.url()), `the Library view is not in the address: ${page.url()}`);
    const row = lib.locator(".sh-lib__row", { hasText: "Find the real question" });
    const sheet = page.locator(".lib-sheet");
    const mine = async () => {
      await page.goto(`${BASE}/workflows`);
      await page.locator('section[aria-label="Routines"]').waitFor({ state: "visible", timeout: 8000 });
      return page.locator(".rt-lib__row", { hasText: "Find the real question" }).count();
    };
    // Backed out of: Close, then a tap outside, then a reload with it open. Nothing is copied.
    await tap(page, row);
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    check(/Name the one of/.test(await sheet.innerText()), `the preview does not show its steps: ${await sheet.innerText()}`);
    check(!/[{}]/.test(await sheet.innerText()), `the preview shows braces: ${await sheet.innerText()}`);
    await shot(page, "library-preview");
    await tap(page, sheet.getByRole("button", { name: "Close" }));
    await sheet.waitFor({ state: "hidden", timeout: 8000 });
    await tap(page, row);
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    await page.touchscreen.tap(195, 60);
    await sheet.waitFor({ state: "hidden", timeout: 8000 });
    await tap(page, row);
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    await page.reload();
    await lib.waitFor({ state: "visible", timeout: 8000 });
    check(!(await sheet.count()) || !(await sheet.isVisible()), "the preview came back after a reload");
    await goHome(page);
    check(!(await pickUp(page)).length, `a preview left rows on Home: ${JSON.stringify(await pickUp(page))}`);
    check(!(await mine()), "a preview backed out of copied the routine");
    // Do the thing: Copy opens the copy, with Undo; Undo takes it back.
    await page.goto(`${BASE}/workflows?view=library`);
    await tap(page, row);
    await tap(page, sheet.getByRole("button", { name: "Copy to my routines" }));
    await page.getByRole("heading", { name: "Find the real question" }).waitFor({ state: "visible", timeout: 8000 });
    check(/id=/.test(page.url()), `Copy did not open the copy: ${page.url()}`);
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await page.waitForTimeout(400);
    check(!(await mine()), "Undo did not take the copy back");
    // Copied again and kept: its row says so, and offers Open yours instead of Copy.
    await page.goto(`${BASE}/workflows?view=library`);
    await tap(page, row);
    await tap(page, sheet.getByRole("button", { name: "Copy to my routines" }));
    await page.getByRole("heading", { name: "Find the real question" }).waitFor({ state: "visible", timeout: 8000 });
    await page.waitForTimeout(400);
    check(await mine(), "the copy is not in Routines");
    await page.goto(`${BASE}/workflows?view=library`);
    check(/yours/.test(await row.innerText()), `the copied routine's row does not say it is yours: ${await row.innerText()}`);
    await tap(page, row);
    check(!(await sheet.getByRole("button", { name: "Copy to my routines" }).count()), "a routine already theirs offers Copy");
    await tap(page, sheet.getByRole("button", { name: "Open yours" }));
    await page.getByRole("heading", { name: "Find the real question" }).waitFor({ state: "visible", timeout: 8000 });
    // No qualifiers on screen (Revision 98): its names ("question · sub") are said plainly, in Lines and in Steps.
    check(!/·/.test(await page.locator("main").innerText()), `Lines shows a qualifier: ${await page.locator("main").innerText()}`);
    // What it takes is its first line, and no line is flagged for using it.
    const lines = page.locator('section[aria-label="Lines"]');
    check(/^Takes aim/.test((await lines.innerText()).trim()), `Lines does not say what it takes: ${await lines.innerText()}`);
    check(!(await lines.locator(".nl-problem-line").count()), `Lines flags a line: ${await lines.innerText()}`);
    // Edit, then Cancel: nothing changes, nothing is left open.
    await tap(page, page.getByRole("button", { name: "Edit", exact: true }));
    await tap(page, page.getByRole("button", { name: "Cancel", exact: true }));
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("button", { name: "Steps", exact: true }));
    await page.waitForTimeout(300);
    // (Steps uses " · " between a row's notes; the qualified name itself must not show.)
    check(!/question · sub/.test(await page.locator("main").innerText()), `Steps shows a qualifier: ${await page.locator("main").innerText()}`);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  "a routine's log gains an entry per finished run; an entry left halfway is a run ended from Home, and keeps what was given": async (page) => {
    await newRoutine(page, "What I noticed", []);
    const what = page.getByLabel("New step: what to do");
    const out = page.getByRole("textbox", { name: "What it gives (optional)" });
    for (const [step, gives] of [["Say what happened", "what happened"], ["Say what set it off", "what set it off"]]) {
      await what.fill(step);
      await out.fill(gives);
      await tap(page, page.getByRole("button", { name: "Add step" }));
      await page.locator(".rt-row", { hasText: `gives ${gives}` }).waitFor({ state: "visible", timeout: 8000 });
    }
    await tap(page, page.getByRole("button", { name: "Save" }));
    check(!(await page.getByRole("button", { name: /^Log ·/ }).count()), "a routine never run offers a log");
    const answer = async (name, text) => {
      const box = page.getByRole("textbox", { name, exact: true });
      await box.waitFor({ state: "visible", timeout: 8000 });
      await box.fill(text);
      await page.waitForTimeout(300);
    };
    // Do the thing: one entry, run to its end.
    await tap(page, page.getByRole("button", { name: "Start" }));
    await answer("what happened", "Snapped at the build");
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await answer("what set it off", "slept badly");
    await tap(page, page.getByRole("button", { name: "Done", exact: true }));
    await page.waitForTimeout(400);
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.locator(".rt-lib__row", { hasText: "What I noticed" }));
    await tap(page, page.getByRole("button", { name: "Log · 1 entry" }));
    const log = page.locator('section[aria-label="Log"]');
    await log.waitFor({ state: "visible", timeout: 8000 });
    check(/Snapped at the build[\s\S]*slept badly/.test(await log.innerText()), `the entry is not in the log: ${await log.innerText()}`);
    await shot(page, "log-one-entry");
    // Start another and walk away: the log still holds one, the run is on Home, and ends there.
    await tap(page, log.getByRole("button", { name: "Add an entry" }));
    await answer("what happened", "Left the meeting early");
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await goHome(page);
    check((await pickUp(page)).some((r) => /Running/.test(r)), `expected the half-done entry on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    await assertEveryRowCanBeEnded(page);
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.locator(".rt-lib__row", { hasText: "What I noticed" }));
    await tap(page, page.getByRole("button", { name: "Log · 1 entry" }));
    check(await log.getByRole("button", { name: "Resume entry" }).count(), "the log does not offer to resume the entry in progress");
    await goHome(page);
    await tap(page, page.locator(".home-loops__row", { hasText: "What I noticed" }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.locator(".rt-lib__row", { hasText: "What I noticed" }));
    await tap(page, page.getByRole("button", { name: "Log · 2 entries" }));
    const text = await log.innerText();
    check(text.indexOf("Left the meeting early") < text.indexOf("Snapped at the build"), `the newest entry is not first: ${text}`);
    check(await log.getByRole("button", { name: "Add an entry" }).count(), "Add an entry is not offered once the run is ended");
    await shot(page, "log-two-entries");
    // Revision 95: a part corrected in place. Walked away from mid-edit, nothing changes; Cancel changes nothing; Done
    // corrects it, with Undo.
    const part = log.getByRole("button", { name: "Correct what set it off" }).first();
    await tap(page, part);
    await log.locator(".log-entry__box textarea").first().fill("half typed");
    await page.goto(`${BASE}/log`);
    await tap(page, page.locator(".log-list__row", { hasText: "What I noticed" }));
    check(!/half typed/.test(await log.innerText()), "a correction walked away from was kept");
    await tap(page, part);
    await log.locator(".log-entry__box textarea").first().fill("not this");
    await tap(page, log.getByRole("button", { name: "Cancel" }));
    check(!/not this/.test(await log.innerText()), "Cancel kept the correction");
    await tap(page, part);
    await log.locator(".log-entry__box textarea").first().fill("ran out of time");
    await tap(page, log.getByRole("button", { name: "Done" }));
    check(/ran out of time/.test(await log.innerText()), "Done did not correct the part");
    await shot(page, "log-corrected");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check(!/ran out of time/.test(await log.innerText()), "Undo did not take the correction back");
    await page.reload();
    await log.waitFor({ state: "visible", timeout: 8000 });
    check(!/ran out of time/.test(await log.innerText()), "the undone correction came back after a reload");
  },

  // Revision 95: Log is its own tool, reached from Home. Start a log backed out of starts nothing; picking a routine
  // starts its first entry in Focus, which is ended from Home like any run.
  "Log is a tool on Home: Start a log backed out of starts nothing, and a log started is a run ended from Home": async (page) => {
    await newRoutine(page, "Morning pages", ["Write three pages"]);
    await tap(page, page.getByRole("button", { name: "Save" }));
    await goHome(page);
    await tap(page, page.getByRole("button", { name: "Open Log" }));
    await page.locator('section[aria-label="Logs"]').waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "log-tool-empty");
    await tap(page, page.getByRole("button", { name: "Start a log" }));
    await page.locator(".log-pick__row", { hasText: "Morning pages" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Close" }));
    await goHome(page);
    check(!(await pickUp(page)).length, `backing out of Start a log started something: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Open Log" }));
    await tap(page, page.getByRole("button", { name: "Start a log" }));
    await tap(page, page.locator(".log-pick__row", { hasText: "Morning pages" }));
    await page.locator(".srun-focus", { hasText: "Write three pages" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the started entry on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Morning pages" }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  "a routine edit walked away from is listed on Home and cancelled from there, with Undo": async (page) => {
    await newRoutine(page, "Morning", ["Water"]);
    await goHome(page);
    check((await pickUp(page)).some((r) => /Editing: 1 unsaved change/.test(r)), `expected the draft on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Cancel edit" }));
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft is still listed after Cancel edit");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check((await pickUp(page)).some((r) => /Editing/.test(r)), "Undo did not bring the draft back");
    await tap(page, page.getByRole("button", { name: "Cancel edit" }));
    await page.reload();
    await page.waitForTimeout(800);
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft came back after a reload");
  },

  "Focus contexts from before the runbook are brought in as runs once, and the old database is left as it was": async (page) => {
    // Focus's old database, as Focus left it, before the app first opens.
    await page.goto(`${BASE}/mindstream-icon.svg`);
    const contexts = require("../src/runbook/fixtures/focus/contexts.json").contexts;
    await page.evaluate((records) => new Promise((resolve, reject) => {
      const open = indexedDB.open("mindstream_focus", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("focusContextsV1", { keyPath: "id" });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction("focusContextsV1", "readwrite");
        for (const r of records) if (r.id !== undefined) tx.objectStore("focusContextsV1").put(r);
        tx.oncomplete = () => { open.result.close(); resolve(); };
      };
    }), contexts);
    const oldDb = () => page.evaluate(() => new Promise((resolve) => {
      const open = indexedDB.open("mindstream_focus");
      open.onsuccess = () => {
        const all = open.result.transaction("focusContextsV1").objectStore("focusContextsV1").getAll();
        all.onsuccess = () => { const v = open.result.version; open.result.close(); resolve(JSON.stringify({ v, records: all.result })); };
      };
    }));
    const before = await oldDb();
    await goHome(page);
    await page.waitForTimeout(800);
    const rows = await pickUp(page);
    // Four contexts were open (one was resolved, two had no focus): each is a run on Home.
    check(rows.length === 4, `expected 4 runs brought in, saw ${JSON.stringify(rows)}`);
    check(rows.some((r) => /Paused: the photo booth to reopen/.test(r)), `the parked context lost its note: ${JSON.stringify(rows)}`);
    await page.reload();
    await page.waitForTimeout(1000);
    check((await pickUp(page)).length === 4, `brought in again after a reload: ${JSON.stringify(await pickUp(page))}`);
    check((await oldDb()) === before, "Focus's old database changed");
    // The one that was deep in a plan opens at its step.
    await tap(page, page.locator(".home-loops__row", { hasText: "Fix the flaky upload" }));
    await page.locator(".srun-focus", { hasText: "Find where uploads are mocked" }).waitFor({ state: "visible", timeout: 8000 });
  },

  // Runbook merge, slice 2: the importer (on /runbook until slice 6, now Import and export at /data).
  "a runbook backup previewed and walked away from is cancelled, and nothing is written": async (page) => {
    await chooseRunbookBackup(page, "p115-backup.json");
    check(/This backup has/.test(await page.locator('[data-test="runbook-holds"]').innerText()), "no import preview");
    await goHome(page);
    check(!(await pickUp(page)).length, `Home lists something: ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/data`);
    await page.locator('[data-test="runbook-stored"]').waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator('[aria-label="Import preview"]').count()), "the preview is still there after walking away");
    // Home brought in the starter routines (the one-time workflows import, slice 4); the preview wrote nothing.
    check(/Stored: 3 routines, 0 runs\./.test(await page.locator('[data-test="runbook-stored"]').innerText()), "something was written");
    // Cancel from the preview itself.
    await chooseRunbookBackup(page, "p115-backup.json");
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    check(!(await page.locator('[aria-label="Import preview"]').count()), "Cancel left the preview");
  },

  "a runbook backup brought in is kept after a reload, Undo takes it back, and another tab sees it": async (page) => {
    const other = await page.context().newPage();
    await other.goto(`${BASE}/runbook`); // the old address still leads there
    await other.locator('[data-test="runbook-stored"]').waitFor({ state: "visible", timeout: 8000 });
    await chooseRunbookBackup(page, "p115-backup.json");
    await tap(page, page.getByRole("button", { name: "Bring in" }));
    const stored = page.locator('[data-test="runbook-stored"]');
    const after = await stored.innerText();
    check(/routines, 35 runs, 8 items from the previous app/.test(after), `not brought in: ${after}`);
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check(/Stored: 0 routines, 0 runs\./.test(await stored.innerText()), `Undo did not take it back: ${await stored.innerText()}`);
    await chooseRunbookBackup(page, "p115-backup.json");
    await tap(page, page.getByRole("button", { name: "Bring in" }));
    await page.waitForTimeout(500);
    await page.reload();
    await stored.waitFor({ state: "visible", timeout: 8000 });
    check((await stored.innerText()) === after, `after a reload: ${await stored.innerText()}`);
    // The other tab took it in without a reload.
    await other.bringToFront();
    await other.waitForTimeout(800);
    const seen = await other.locator('[data-test="runbook-stored"]').innerText();
    check(seen === after, `the other tab shows: ${seen}`);
    await other.close();
    await goHome(page);
  },

  // Runbook merge, slice 4: Workflows is the routine library.
  "starting a routine from the library leaves nothing waiting, and its run is ended from Home": async (page) => {
    await page.goto(`${BASE}/workflows`);
    await tap(page, page.getByRole("button", { name: "Start Plan execution" }));
    await page.locator(".srun-focus", { hasText: "State the outcome to reach" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    const rows = await pickUp(page);
    check(!rows.some((r) => /Waiting on/.test(r)), `something is waiting: ${JSON.stringify(rows)}`);
    check(rows.some((r) => /Running: State the outcome to reach/.test(r)), `expected the run on Home, saw ${JSON.stringify(rows)}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Plan execution" }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  // Goals slice 5: a goal started and walked away from; the wizard left halfway; a goal removed.
  "a goal started and walked away from is listed on Home, set aside there, and taken up again": async (page) => {
    // (Decision 11: worked by the general routine; it waits after the plan, at the steps too big for one sitting.)
    await startGoal(page, "A song for my sister", false);
    await tap(page, page.locator(".goals__step").getByRole("button", { name: "How this works" }));
    await page.locator(".goals__how-text", { hasText: "Work it out" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    let rows = await pickUp(page);
    // (Revision 79: steps are explicit operations, reading the aim in quotes.)
    check(rows.length === 1 && /^At: .*“A song for my sister”/.test(rows[0]), `expected one goal row, saw ${JSON.stringify(rows)}`);
    await page.reload();
    await page.waitForTimeout(800);
    check((await pickUp(page)).length === 1, "the goal did not survive a reload");
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check(!(await pickUp(page)).length, `rows remain after Set aside: ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/goals`);
    await tap(page, page.locator(".goals__open", { hasText: "A song for my sister" }));
    await tap(page, page.getByRole("button", { name: "Take it up again" }));
    await page.locator(".goals__step").waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).length === 1, "the goal is not listed after Take up");
  },

  // The investigate unit (general-routine proposal, decision 7): a new goal reads Aim · How · I expect · Doing · Came
  // back · So · Then. What the person expects survives a reload; done steps fold to a line each; left halfway it is one
  // row on Home; Then's Set aside ends it, with Undo.
  // Decision 10: the general routine is a routine; the seven labels are a view over its steps.
  "a goal is worked by the general routine: what done means and the guess sit under I expect, left halfway it is one row, and Set aside has Undo": async (page) => {
    await startGoal(page, "Sam's 30th, Saturday", false, "Food is the big job");
    const fold = page.locator(".unit__fold", { hasText: "List, point by point" });
    await fold.waitFor({ state: "visible", timeout: 8000 });
    check((await fold.innerText()).includes("Food is the big job"), "the guess is not folded with what it gave");
    const labels = (await page.locator(".unit .unit__lab").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
    check(/^I expect/i.test(labels[0] ?? ""), `what done means is not under I expect: ${JSON.stringify(labels)}`);
    check(labels.some((l) => /^how/i.test(l)), `the plan is not under How: ${JSON.stringify(labels)}`);
    // Revision 99: no choice to make; the step after the plan picks out what is too big, in a box, and may be left empty.
    check(!(await page.locator(".goals__step .goals__option").count()), "the general routine still asks for a choice");
    check(/^Pick out which steps of/.test((await page.locator(".goals__step .goals__words").first().innerText()).trim()), "the step after the plan does not pick out what is too big");
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one row for the goal, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    await tap(page, page.locator(".home-loops__row", { hasText: "Sam's 30th, Saturday" }));
    await fold.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "More for this goal" }));
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Set aside" }));
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await goHome(page);
    check((await pickUp(page)).length === 1, `Undo did not bring the goal back: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check(!(await pickUp(page)).length, `rows remain after Set aside: ${JSON.stringify(await pickUp(page))}`);
  },

  // Decision 11: split, each part is a goal of its own (its own row on Home, naming the goal); the goal waits on them,
  // and goes on with what came back. Backed out of before the parts are started, nothing is made.
  "split into the plan's steps: walked away from, nothing is made; each part is its own row; a part set aside is gone without it; the goal set aside takes the rest": async (page) => {
    // Revision 99: the steps of the plan too big for one sitting are the parts.
    const parts = "Pick a place Sam loves, so there is somewhere to go\nAsk the friends, so they come";
    await startGoal(page, "Sam's 30th", false, "A dinner out", `${parts}\nBook a table`);
    const step = page.locator(".goals__step");
    const toParts = async () => {
      for (let i = 0; i < 6 && !(await step.getByRole("button", { name: "Work on the parts" }).count()); i++) {
        const box = step.locator("textarea:not(.v-textarea__sizer)").first();
        if (/^Pick out which steps of/.test((await step.locator(".goals__words").first().innerText()).trim()) && !(await box.inputValue())) await box.fill(parts);
        await tap(page, step.getByRole("button", { name: /^(Begin|Next)$/ }));
      }
    };
    await toParts();
    await step.locator(".goals__words", { hasText: /^Find out what each of/ }).waitFor({ state: "visible", timeout: 8000 });
    check(await step.getByRole("button", { name: "Work on the parts" }).count(), "the split step does not offer to work on the parts");
    check(await step.getByRole("button", { name: /^Put together/ }).isDisabled(), "Put together can be tapped before the parts are started");
    // Walked away from before the parts are started: nothing is made.
    await goHome(page);
    check((await pickUp(page)).length === 1, `backing out of the split made rows: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Sam's 30th" }));
    await step.waitFor({ state: "visible", timeout: 8000 });
    await toParts();
    await tap(page, step.getByRole("button", { name: "Work on the parts" }));
    await step.getByText(/2 of 2 still being worked out/).waitFor({ state: "visible", timeout: 8000 });
    // Each part is its own row on Home, naming the goal; the goal waits on them. Every row can be ended.
    await goHome(page);
    const rows = await pickUp(page);
    check(rows.length === 3, `expected the goal and its two parts, saw ${JSON.stringify(rows)}`);
    check(rows.filter((r) => /^Part of “Sam's 30th”/.test(r)).length === 2, `the parts do not name the goal: ${JSON.stringify(rows)}`);
    check(rows.some((r) => /Waiting on 2 parts/.test(r)), `the goal does not say it is waiting: ${JSON.stringify(rows)}`);
    await assertEveryRowCanBeEnded(page);
    await goHome(page);
    // A part set aside: the goal goes on without it.
    await tap(page, page.locator(".home-loops__list li", { hasText: "Ask the friends" }).getByRole("button", { name: "Set aside" }));
    await goHome(page);
    check((await pickUp(page)).length === 2, `the part set aside is still listed: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Sam's 30th" }).last());
    await step.getByText(/1 of 2 still being worked out/).waitFor({ state: "visible", timeout: 8000 });
    // The goal set aside takes its open part with it; Undo brings both back.
    await goHome(page);
    await tap(page, page.locator(".home-loops__list li", { hasText: "Waiting on" }).getByRole("button", { name: "Set aside" }));
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain after the goal was set aside: ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 97: raising questions is a step of the general routine. Each question raised is a goal of its own, listed
  // on Home and ended there; walked away from, the goal waits on it; set aside, the goal takes it along.
  "questions raised are each a goal of its own, listed on Home; walked away from, the goal waits; set aside, it takes them along": async (page) => {
    await startGoal(page, "Sam's 30th", false, null);
    const step = page.locator(".goals__step");
    const box = step.locator("textarea:not(.v-textarea__sizer)").first();
    await box.fill("It is done when everyone has a date");
    await tap(page, step.getByRole("button", { name: "Next" }));
    await step.locator(".goals__words", { hasText: /is not known yet/ }).waitFor({ state: "visible", timeout: 8000 });
    await box.fill("Which weekend is free for everyone?");
    await tap(page, step.getByRole("button", { name: "Next" }));
    await step.locator(".goals__words", { hasText: /^Find out what each of/ }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, step.getByRole("button", { name: "Work on the parts" }));
    await goHome(page);
    const rows = await pickUp(page);
    check(rows.length === 2 && rows.some((r) => /Which weekend is free/.test(r) && /^Part of “Sam's 30th”/.test(r)), `the question is not a goal of its own naming the goal: ${JSON.stringify(rows)}`);
    check(rows.some((r) => /Waiting on 1 part/.test(r)), `the goal does not wait on its question: ${JSON.stringify(rows)}`);
    await assertEveryRowCanBeEnded(page);
    await goHome(page);
    await tap(page, page.locator(".home-loops__list li", { hasText: "Waiting on" }).getByRole("button", { name: "Set aside" }));
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain after the goal was set aside: ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 98: what still falls short is the definition of not done. The same routine is run on the result, as a goal
  // of its own (a row on Home naming the goal); what it gives back is what the first goal gives. Set aside, the goal
  // takes it along. Nothing short: the goal is done with no improvement.
  "what still falls short: the same routine runs on the result as a goal of its own, listed on Home, set aside with the goal": async (page) => {
    await startGoal(page, "A poem for June", false);
    const step = page.locator(".goals__step");
    const say = (w) => (/still falls short of/.test(w) ? "The last line does not land" : /as a claim about/.test(w) ? "Twelve lines about June" : "Something about this");
    const pick = (options) => (options.includes("Do it") ? "Do it" : options[0]);
    const improve = step.getByRole("button", { name: "Improve it" });
    check(await walkGoal(page, { until: async () => !!(await improve.count()), answerFor: say, pick, short: true, max: 30 }), "the goal never offered to improve what falls short");
    check((await step.getByRole("button", { name: /^(Take the improved one|Go on without it)$/ }).count()) && (await step.getByRole("button", { name: /^(Take the improved one|Go on without it)$/ }).isDisabled()), "the improvement can be passed before it is started");
    await tap(page, improve);
    await goHome(page);
    const rows = await pickUp(page);
    check(rows.length === 2 && rows.some((r) => /^Part of “A poem for June”/.test(r) && /Twelve lines about June/.test(r)), `the improvement is not a goal of its own, on the result, naming the poem: ${JSON.stringify(rows)}`);
    check(rows.some((r) => /Waiting on 1 part/.test(r)), `the poem does not wait on its improvement: ${JSON.stringify(rows)}`);
    // One level down: the same routine, from what done means, on the result.
    await tap(page, page.locator(".home-loops__row", { hasText: "Twelve lines about June" }).first());
    await step.locator(".goals__words", { hasText: /^List what “Make “Twelve lines about June/ }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    await tap(page, page.locator(".home-loops__list li", { hasText: "Waiting on" }).getByRole("button", { name: "Set aside" }));
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain after Set aside: ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 98: nothing falls short, and the goal is done: no improvement is made.
  "nothing falls short: the goal is done, and no improvement is made": async (page) => {
    await startGoal(page, "A thank-you note", false);
    const pick = (options) => (options.includes("Do it") ? "Do it" : options[0]);
    check(await walkGoal(page, { until: async () => !!(await page.locator(".goals__done").count()), pick, max: 30 }), "with nothing short, the goal did not end");
    await goHome(page);
    check(!(await pickUp(page)).length, `a goal with nothing short left rows: ${JSON.stringify(await pickUp(page))}`);
  },

  "a goal waiting on the world stays on Home as waiting, in its own words, and I'm back goes on": async (page) => {
    await startGoal(page, "A short story");
    const answer = async (text) => {
      await page.locator(".goals__step textarea").first().fill(text);
      await tap(page, page.locator(".goals__step").getByRole("button", { name: /^(Next|I’m back)$/ }));
    };
    await answer("my brother\nthe last story he read me");
    await answer("an opening\na turn\nan ending");
    // "Done enough" and the limits are asked where they are used (Revision 74), then on to the first wait.
    for (let i = 0; i < 8 && !(await page.locator(".goals__waiting").count()); i++) await answer(`answer ${i}`);
    await page.locator(".goals__waiting").waitFor({ state: "visible", timeout: 8000 });
    const waiting = (await page.locator(".goals__waiting").textContent()).trim();
    await goHome(page);
    const rows = await pickUp(page);
    // (Decision 11: the wait is inside Make it, drilled into from Do it; the row says so.)
    check(rows.length === 1 && rows[0].includes(waiting.slice(0, 20)), `expected a waiting row in the wait's own words (${JSON.stringify(waiting)}), saw ${JSON.stringify(rows)}`);
    await page.goBack();
    await tap(page, page.locator(".goals__step").getByRole("button", { name: "I’m back" }));
    await page.locator(".goals__step textarea").first().waitFor({ state: "visible", timeout: 8000 });
    // Typed and walked away from: kept.
    await page.locator(".goals__step textarea").first().fill("a voice memo, three minutes");
    await page.waitForTimeout(900);
    await page.reload();
    await page.locator(".goals__step textarea").first().waitFor({ state: "visible", timeout: 8000 });
    check((await page.locator(".goals__step textarea").first().inputValue()) === "a voice memo, three minutes", "what was typed was lost on a reload");
  },

  // Goals slice 6b: Change how this goes, left halfway and then kept; Undo takes it back.
  "Change how this goes, left halfway, changes nothing; kept, the goal meets it next; Undo takes it back": async (page) => {
    await startGoal(page, "A song for my sister");
    const step = page.locator(".goals__step .goals__words").first();
    const first = await step.innerText();
    const open = async () => {
      await tap(page, page.getByRole("button", { name: "More for this goal" }));
      await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Change how this goes" }));
    };
    const dialog = page.locator(".v-dialog");
    await open();
    await tap(page, dialog.getByText("Ask something extra here, every time"));
    // (Choosing moves on by itself.)
    await dialog.getByLabel("The question").fill("What would she hum along to?");
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    check((await step.innerText()) === first, "a change left halfway changed the step");
    await open();
    await tap(page, dialog.getByText("Ask something extra here, every time"));
    // (Choosing moves on by itself.)
    await dialog.getByLabel("The question").fill("What would she hum along to?");
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    await dialog.locator(".goals__row--changed", { hasText: "What would she hum along to?" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, dialog.getByRole("button", { name: "Keep" }));
    await page.locator(".goals__step textarea").first().fill("the lullaby");
    await tap(page, page.locator(".goals__step").getByRole("button", { name: "Next", exact: true }));
    await page.locator(".goals__step .goals__words", { hasText: "What would she hum along to?" }).waitFor({ state: "visible", timeout: 8000 });
    // Undo of a change: from the notice of the next change, here a skip.
    await open();
    await tap(page, dialog.getByText("Skip it from now on"));
    // (Choosing moves on by itself.)
    await tap(page, dialog.getByRole("button", { name: "Keep" }));
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await page.locator(".goals__step .goals__words", { hasText: "What would she hum along to?" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the goal's one row, saw ${JSON.stringify(await pickUp(page))}`);
  },

  // Ease of input (Revision 72): the box is ready to type in after each move, Enter goes on in a box that takes one
  // answer, choosing moves on by itself, a stray tap outside a wizard loses nothing, and rewording replaces the words.
  "a goal is answered by typing and Enter, with no tap into each box": async (page) => {
    await page.goto(`${BASE}/goals`);
    await tap(page, page.getByRole("button", { name: "Start a goal" }));
    const dialog = page.locator(".v-dialog");
    await page.keyboard.type("A birthday card");
    // A tap on the dimmed page outside keeps the wizard and what was typed.
    await page.touchscreen.tap(10, 10);
    await page.waitForTimeout(400);
    check((await dialog.locator("textarea").first().inputValue()) === "A birthday card", "a tap outside lost the aim");
    await tap(page, dialog.locator("textarea").first());
    // Decision 11: the aim is the only question; Enter starts the goal.
    await page.keyboard.press("Enter");
    const step = page.locator(".goals__step");
    await step.waitFor({ state: "visible", timeout: 8000 });
    const first = await step.locator(".goals__words").first().innerText();
    check(await page.evaluate(() => !!document.activeElement?.closest(".goals__step")), "the first step's box was not ready to type in");
    // Decision 11: the first step (what done means) is a list: Enter keeps lines.
    const list = step.getByLabel("One per line");
    check(await list.count(), `the first step is not a list: ${first}`);
    await page.keyboard.type("a pop-up card");
    await page.keyboard.press("Enter");
    await page.keyboard.type("my old school card");
    check((await list.inputValue()) === "a pop-up card\nmy old school card", "Enter in a list box did not start a new line");
    await tap(page, step.getByRole("button", { name: "Next" }));
    // Walk on to a one-answer box (Do it): Enter there goes on (Revision 79: each step is one box).
    for (let i = 0; i < 12 && !(await step.locator(".goals__words", { hasText: /^Describe what came of taking/ }).count()); i++) {
      if (await step.getByRole("button", { name: /^Begin$/ }).count()) await tap(page, step.getByRole("button", { name: /^Begin$/ }));
      else {
        const asks = /is not known yet|^Pick out which steps of/.test(await step.locator(".goals__words").first().innerText());
        await step.locator("textarea:not(.v-textarea__sizer)").first().fill(asks ? "" : `answer ${i}`);
        await tap(page, step.getByRole("button", { name: "Next" }));
      }
    }
    const one = await step.locator(".goals__words").first().innerText();
    await tap(page, step.locator("textarea:not(.v-textarea__sizer)").first());
    await page.keyboard.type("a card with a pop-up cake");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    check((await step.locator(".goals__words").first().innerText()) !== one, `Enter did not go on from “${one}”`);
    check(await page.evaluate(() => !!document.activeElement?.closest(".goals__step")), "the next box was not ready to type in");
    // Say it differently: the old words are selected, so typing replaces them.
    await tap(page, page.getByRole("button", { name: "More for this goal" }));
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Change how this goes" }));
    await tap(page, dialog.getByText("Say it differently"));
    await dialog.getByLabel("In your words").waitFor({ state: "visible", timeout: 8000 });
    await page.keyboard.type("Who is it for?");
    check((await dialog.getByLabel("In your words").inputValue()) === "Who is it for?", `typing did not replace the old words: ${await dialog.getByLabel("In your words").inputValue()}`);
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the goal's one row, saw ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 71: each goal runs its own copy of its method; a change in one reaches no other, and the copies are kept
  // with their goals, not listed in Routines.
  "a change made in one goal stays in that goal, and goals' own methods are not listed in Routines": async (page) => {
    await startGoal(page, "A birthday card");
    const step = page.locator(".goals__step");
    const words = () => step.locator(".goals__words").first().innerText();
    const before = await words();
    await tap(page, page.getByRole("button", { name: "More for this goal" }));
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Change how this goes" }));
    const dialog = page.locator(".v-dialog");
    await tap(page, dialog.getByText("Skip it from now on"));
    check(/in this goal only/.test(await dialog.innerText()), "the preview does not say the change is this goal's only");
    await tap(page, dialog.getByRole("button", { name: "Keep" }));
    await page.waitForTimeout(400);
    check((await words()) !== before, "the skip did not reach this goal");
    await startGoal(page, "A thank-you note");
    check((await words()) === before.replace("A birthday card", "A thank-you note"), `the other goal's change reached this one: ${await words()}`);
    await page.goto(`${BASE}/workflows`);
    await page.waitForTimeout(800);
    check(!/Make something|Shape it/.test(await page.locator("main").innerText()), "a goal's own method is listed in Routines");
    await goHome(page);
    check((await pickUp(page)).length === 2, `expected both goals on Home, saw ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 76: Make it a way of working. A goal's own method kept in Routines under a name; backing out keeps nothing;
  // a later goal can start from it; taken out of Routines, it is no longer offered.
  "a goal's method kept as a way of working is in Routines by name and a later goal can start from it; backing out keeps nothing": async (page) => {
    await startGoal(page, "A page for my pottery classes");
    const openKeep = async () => {
      await tap(page, page.getByRole("button", { name: "More for this goal" }));
      await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Keep as a way of working" }));
    };
    const dialog = page.locator(".v-dialog");
    // Start it and back out: nothing is kept.
    await openKeep();
    await dialog.locator("input").first().fill("How I make a page");
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await page.goto(`${BASE}/workflows`);
    await page.waitForTimeout(800);
    check(!/How I make a page/.test(await page.locator("main").innerText()), "backing out kept a routine");
    // Do the thing.
    await page.goto(`${BASE}/goals`);
    await tap(page, page.locator(".goals__open", { hasText: "A page for my pottery classes" }));
    await page.locator(".goals__step").waitFor({ state: "visible", timeout: 8000 });
    await openKeep();
    check(await dialog.getByText("I’d call this way of working…").count(), "the name is not asked in the person's own words");
    await dialog.locator("input").first().fill("How I make a page");
    await tap(page, dialog.getByRole("button", { name: "Keep" }));
    await page.waitForTimeout(500);
    await page.goto(`${BASE}/workflows`);
    await page.waitForTimeout(800);
    check(/How I make a page/.test(await page.locator("main").innerText()), "the kept way is not listed in Routines");
    // A later goal can start from it, by its name.
    await page.goto(`${BASE}/goals`);
    await tap(page, page.getByRole("button", { name: "Start a goal" }));
    await dialog.locator("textarea").first().fill("A page for my summer course");
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    check(await dialog.getByText("my way “How I make a page”").count(), `the kept way is not offered by name: ${JSON.stringify(await dialog.innerText())}`);
    await tap(page, dialog.getByText("my way “How I make a page”"));
    await tap(page, dialog.getByRole("button", { name: "Start" }));
    await page.locator(".goals__step").waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).length === 2, `expected both goals on Home, each with its own ending, saw ${JSON.stringify(await pickUp(page))}`);
    check((await page.getByRole("button", { name: "Set aside" }).count()) === 2, "a goal on Home has no Set aside");
  },

  // Review gaps 4, 6 and 9 (reports/goals-implementation-review.md): where you are inside a breakdown, what you have
  // written so far, and a finished goal's changed aim starting a goal of its own.
  "inside a fix the goal says which problem of how many, where it is in its plan, and what was written so far": async (page) => {
    await startGoal(page, "A page for my pottery classes");
    const step = page.locator(".goals__step");
    const inFix = await walkGoal(page, {
      until: async () => (await page.locator(".goals__crumb").allTextContents()).some((c) => /No dates/.test(c)),
      answerFor: (w) => (/change the whole/i.test(w) ? "No dates\nBooking is confusing" : "Something about this"),
      pick: (o) => o.find((x) => /Fix the big problems/.test(x)) ?? o[0],
    });
    check(inFix, "never reached the fix for the first problem");
    const crumbs = (await page.locator(".goals__crumb").allTextContents()).join(" ");
    check(/No dates/.test(crumbs) && !/Booking/.test(crumbs) && /1 of 2/.test(crumbs), `the path does not say which problem of how many: ${JSON.stringify(crumbs)}`);
    // (A goal made as a unit has no "The whole plan": its Doing is the plan, the step it is inside marked there.)
    const here = await page.locator(".unit__here-row").allTextContents();
    // Decision 10: the outline is the general routine's; the goal is inside its way (the path above says where in it).
    // (Decision 11: Make it is drilled into from Do it, a goal of its own; its outline marks the fix it is in.)
    check(here.length === 1 && /Fix the big problems/.test(here[0]), `the plan does not mark where the goal is: ${JSON.stringify(here)}`);
    await tap(page, page.getByRole("button", { name: "Written so far" }));
    const written = await page.locator("[aria-label='Written so far'] .goals__written").allTextContents();
    check(written.some((w) => /No dates\s+Booking is confusing/.test(w)), `what was written is not shown: ${JSON.stringify(written.slice(-3))}`);
  },

  // Revision 66 (review gap 10): a step worked out as a goal of its own, of another kind; what it gives comes back.
  // Revision 75, reshaped 2026-12-03: under "I'm not sure yet", what is in the way opens its strategies by their cues,
  // the ones that fit the step first; one runs as a part of the step, from what it takes, and what it gives comes back.
  // Backing out makes nothing. "I'm waiting on something" turns the step into a wait, with Undo.
  "a way that fits a step: backed out of, nothing is made; run, what it gives comes back; waiting on something is a wait": async (page) => {
    await startGoal(page, "A fitness certification", "I have to choose");
    const step = page.locator(".goals__step");
    const dialog = page.locator(".v-dialog");
    await step.locator(".goals__words", { hasText: "as the question it has to answer" }).waitFor({ state: "visible", timeout: 8000 });
    const sure = () => tap(page, step.getByRole("button", { name: "I’m not sure yet" }).first());
    // Back out: the strategies, Back, Cancel.
    await sure();
    await tap(page, dialog.getByText("I don’t know enough yet"));
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    const cues = await dialog.locator(".goals__ways .goals__choice strong").allTextContents();
    check(cues[0] === "I don’t even know what I’m asking", `the way that fits the step is not first: ${JSON.stringify(cues)}`);
    check(cues.at(-1) === "None of these", `the strategies have no way to go on without one: ${JSON.stringify(cues)}`);
    await tap(page, dialog.getByRole("button", { name: "Back" }));
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await goHome(page);
    check((await pickUp(page)).length === 1, `backing out of a way made a goal: ${JSON.stringify(await pickUp(page))}`);
    // Run it.
    await page.goto(`${BASE}/goals`);
    await tap(page, page.locator(".goals__open", { hasText: "A fitness certification" }));
    await sure();
    await tap(page, dialog.getByText("I don’t know enough yet"));
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    await tap(page, dialog.getByText("I don’t even know what I’m asking"));
    await tap(page, dialog.getByRole("button", { name: "Start" }));
    await step.waitFor({ state: "visible", timeout: 8000 });
    // Its aim is said once: the title, not again after "Part of"; what way it is, under How this works.
    const title = (await page.locator(".goals__aim").innerText()).trim();
    const partLine = await page.locator(".goals__kind", { hasText: "Part of" }).innerText();
    check(!partLine.includes(title), `the part's aim is said again after Part of: ${JSON.stringify(partLine)}`);
    check(!(await page.locator(".goals__how-text").count()), "How this works is open before it is tapped");
    await tap(page, step.getByRole("button", { name: "How this works" }));
    check(/Find the real question/.test(await page.locator(".goals__how-text").innerText()), "the part is not named by its way under How this works");
    check(/“A fitness certification”/.test(await step.locator(".goals__words").first().innerText()), "the way did not start from the aim");
    // D15: one row per goal; the part is reached through the goal it is part of.
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one row for the goal and its part, saw ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/goals`);
    await tap(page, page.locator(".goals__open", { hasText: "as the question it has to answer" }));
    await step.waitFor({ state: "visible", timeout: 8000 });
    // Find the real question is four steps (Revisions 79 and 87); the last one gives the question.
    await walkGoal(page, {
      until: async () => !!(await page.getByRole("button", { name: /Back to/ }).count()),
      answerFor: (w) => (/^List every question/.test(w) ? "which pays\nwhich is respected" : /^Narrow/.test(w) ? "Which certification is worth the money" : "Something about this"),
    });
    await tap(page, page.getByRole("button", { name: /Back to/ }).first());
    await step.waitFor({ state: "visible", timeout: 8000 });
    check((await step.locator("textarea:not(.v-textarea__sizer)").first().inputValue()) === "Which certification is worth the money", "what the way gave did not come back to the step");
    // I'm waiting on something: the step becomes a wait, and Undo takes it back.
    await sure();
    await tap(page, dialog.getByText("I’m waiting on something"));
    await dialog.locator("input").first().fill("a reply from the gym");
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    await tap(page, dialog.getByRole("button", { name: "Keep" }));
    await step.locator(".goals__words", { hasText: "a reply from the gym" }).waitFor({ state: "visible", timeout: 8000 });
    check(await step.getByRole("button", { name: "I’m back" }).count(), "the wait has no I’m back");
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await step.locator(".goals__words", { hasText: "as the question it has to answer" }).waitFor({ state: "visible", timeout: 8000 });
    // It's too big: the change wizard opens on splitting this step; Cancel changes nothing.
    await sure();
    await tap(page, dialog.getByText("It’s too big"));
    check(await dialog.getByText("One per line").count(), "It’s too big does not ask for the smaller steps");
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await step.locator(".goals__words", { hasText: "as the question it has to answer" }).waitFor({ state: "visible", timeout: 8000 });
  },

  "a step worked out as its own goal: backing out makes nothing, the goal and its part end from Home as one row, and what it gives comes back to the step": async (page) => {
    await startGoal(page, "A page for my pottery classes", false);
    await toDoIt(page);
    const step = page.locator(".goals__step");
    // (The first screen may be a form: each of its questions has the action; this takes the first.)
    // (The step's full words: on the page an opening that repeats the title is left out; the box's label keeps them.)
    // (Decision 11: drilling into Do it is doing the goal's own aim, so the sheet and the new goal start from it.)
    const asked = "A page for my pottery classes";
    await tap(page, step.getByRole("button", { name: "I’m not sure yet" }).first());
    const dialog = page.locator(".v-dialog");
    // It asks what is in the way first (that is why it was opened), under the step's own words; then the aim.
    await dialog.getByText("Right now…").waitFor({ state: "visible", timeout: 8000 });
    check(await dialog.getByText(asked).count(), "the sheet does not say which step it is about");
    await tap(page, dialog.getByText("I have to choose"));
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    // The Decide strategies, then None of these: on to my own words.
    await tap(page, dialog.getByText("None of these"));
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    check((await dialog.locator("textarea").first().inputValue()) === asked.replace(/…$/, "").trim(), "the new goal's aim did not start from the step's words");
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    await goHome(page);
    check((await pickUp(page)).length === 1, `backing out made a goal: ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/goals`);
    await tap(page, page.locator(".goals__open", { hasText: "A page for my pottery classes" }));
    await step.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, step.getByRole("button", { name: "I’m not sure yet" }).first());
    await tap(page, dialog.getByText("I have to choose"));
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    await tap(page, dialog.getByText("None of these"));
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    check(await dialog.getByText("I need to decide…").count(), "the aim's stem does not follow the answer chosen");
    await dialog.locator("textarea").first().fill("Which booking tool?");
    for (let i = 0; i < 3 && !(await dialog.getByRole("button", { name: "Start" }).count()); i++) await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    await tap(page, dialog.getByRole("button", { name: "Start" }));
    await step.waitFor({ state: "visible", timeout: 8000 });
    const kinds = (await page.locator(".goals__kind").allTextContents()).join(" ");
    check(/Part of A page for my pottery classes/.test(kinds), `the part does not say what it is part of: ${JSON.stringify(kinds)}`);
    // Walk away with both open (D15): one row for the goal, and Set aside there ends it with its part; Undo brings both back.
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected one row for the goal and its part, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check(!(await pickUp(page)).length, `the part was left on Home after its goal was set aside: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await page.reload();
    await page.waitForTimeout(800);
    check((await pickUp(page)).length === 1, `Undo did not bring the goal back as one row: ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/goals`);
    await tap(page, page.locator(".goals__open", { hasText: "Which booking tool?" }));
    await step.waitFor({ state: "visible", timeout: 8000 });
    // (Decision 11: worked by the general routine, it hands back its claim.)
    await walkGoal(page, {
      max: 140,
      until: async () => !!(await page.locator(".goals__done").count()),
      answerFor: (w) => (/as a claim about/i.test(w) ? "The calendar tool, it is free" : "Something about this"),
    });
    await page.locator(".goals__done").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: /^Back to/ }));
    await step.waitFor({ state: "visible", timeout: 8000 });
    const parts = await step.locator(".goals__parts .goals__row").allTextContents();
    check(parts.length === 1 && /Which booking tool\?/.test(parts[0]) && /Gave: The calendar tool/.test(parts[0]), `the step does not show what its part gave: ${JSON.stringify(parts)}`);
    const field = await step.locator("textarea").first().inputValue();
    check(/The calendar tool, it is free/.test(field), `what the part gave did not come back into the step: ${JSON.stringify(field)}`);
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the parent alone on Home once its part is done, saw ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 64: one question, one box; several answers shown together as a form, each its own step.
  // Revision 79: no shipped routine has a form; each step is one box. (A person's older copy with a form still shows
  // one; src/goals/goalView.test.js covers that.) What was typed survives a reload; Back shows the answer given.
  "a step walked away from keeps what was typed; Back shows the answer given": async (page) => {
    await startGoal(page, "A song for my sister");
    const step = page.locator(".goals__step");
    const box = () => step.locator("textarea:not(.v-textarea__sizer)").first();
    const first = await step.locator(".goals__words").first().innerText();
    await box().fill("my sister, for her thirtieth");
    await page.waitForTimeout(900);
    await page.reload();
    await step.waitFor({ state: "visible", timeout: 8000 });
    check((await box().inputValue()) === "my sister, for her thirtieth", "what was typed was lost on a reload");
    await tap(page, step.getByRole("button", { name: "Next", exact: true }));
    check((await step.locator(".goals__words").first().innerText()) !== first, "Next did not go on");
    await tap(page, step.getByRole("button", { name: "Back" }));
    await step.locator(".goals__words", { hasText: first.slice(0, 20) }).waitFor({ state: "visible", timeout: 8000 });
    check((await box().inputValue()) === "my sister, for her thirtieth", "Back did not show the answer given");
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the goal's one row, saw ${JSON.stringify(await pickUp(page))}`);
  },

  "Start a goal left halfway makes nothing": async (page) => {
    await page.goto(`${BASE}/goals`);
    await tap(page, page.getByRole("button", { name: "Start a goal" }));
    await page.locator(".v-dialog textarea").first().fill("Half a thought");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Cancel" }));
    check(!(await page.locator(".goals__open").count()), "a goal was made");
    await goHome(page);
    check(!(await pickUp(page)).length, `rows after a cancelled wizard: ${JSON.stringify(await pickUp(page))}`);
  },

  "a goal removed hands its steps back to Focus, where they can be ended, and Undo brings it back": async (page) => {
    await startGoal(page, "Should I learn the cello?", false);
    await tap(page, page.getByRole("button", { name: "More for this goal" }));
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Remove" }));
    await tap(page, page.getByRole("button", { name: "Undo" }));
    await goHome(page);
    check((await pickUp(page)).length === 1, `after Undo, expected the goal's row, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Should I learn the cello?" }));
    await tap(page, page.getByRole("button", { name: "More for this goal" }));
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Remove" }));
    await goHome(page);
    const rows = await pickUp(page);
    check(rows.length === 1 && !/^At:/.test(rows[0]), `expected its run as a Focus row, saw ${JSON.stringify(rows)}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Work it out" }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  // Goals slice 3: a value chosen from the types, and what the routine takes and gives declared, in Edit.
  "a routine's types and what it takes and gives (Takes and Gives rows), set in Edit and walked away from, are cancelled from Home": async (page) => {
    await newRoutine(page, "Make something", ["Rough it out", "How did it feel?"]);
    // Revision 92: what a step gives is typed in plain words; a type's words are read back to the type.
    await giveValue(page, "Rough it out", "draft");
    await page.locator(".rt-row", { hasText: "gives latest draft" }).waitFor({ state: "visible", timeout: 8000 });
    await giveValue(page, "How did it feel?", "how it felt");
    // A value passed over by later steps is flagged on its row, with its fix; the last step's is offered on the Gives row.
    const gives = page.locator('[aria-label="Gives"]');
    await tap(page, page.locator('[aria-label="Nothing uses latest draft yet"]').getByRole("button", { name: "The routine gives it back" }));
    await gives.locator(".v-chip", { hasText: "latest draft" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByLabel("The routine gives how it felt"));
    await page.getByLabel("Gives how it felt", { exact: true }).waitFor({ state: "visible", timeout: 8000 });
    // Taken off the Gives row, it is offered there again.
    await tap(page, page.getByLabel("Gives how it felt", { exact: true }));
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Remove" }));
    await page.getByLabel("The routine gives how it felt").waitFor({ state: "visible", timeout: 8000 });
    // A step opened, typed in and left with Cancel changes nothing.
    await tap(page, page.getByRole("button", { name: "Change Rough it out" }));
    await page.locator(".rt-open").getByRole("textbox", { name: "What it gives (optional)" }).fill("something else");
    await tap(page, page.locator(".rt-open").getByRole("button", { name: "Cancel" }));
    await page.locator(".rt-row", { hasText: "gives latest draft" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Editing: \d+ unsaved changes/.test(r)), `expected the draft on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Cancel edit" }));
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft is still listed after Cancel edit");
  },

  // Revision 92: a step is added as an operation, in plain words; a warning carries its fix.
  "a step is added as an operation (what to do, a value used by tap, what it gives), a value nothing gives is fixed by tap, and the edit left halfway is cancelled from Home": async (page) => {
    await newRoutine(page, "Iteration", []);
    const what = page.getByLabel("New step: what to do");
    const out = page.getByRole("textbox", { name: "What it gives (optional)" });
    await what.fill("State objective");
    await out.fill("what matters");
    await tap(page, page.getByRole("button", { name: "Add step" }));
    await page.locator(".rt-row", { hasText: "gives what matters" }).waitFor({ state: "visible", timeout: 8000 });
    // The value is offered by tap, and goes into the step's words by its plain name.
    await what.fill("List the steps toward");
    await tap(page, page.getByLabel("Use what matters"));
    check((await what.inputValue()) === "List the steps toward {what matters}", `the tapped value was not put in: ${await what.inputValue()}`);
    await out.fill("steps");
    await tap(page, page.getByRole("button", { name: "Add step" }));
    const second = page.locator(".rt-row", { hasText: "List the steps toward what matters" });
    await second.waitFor({ state: "visible", timeout: 8000 });
    check(!(await second.locator('[role="group"]').count()), "a value written in plain words was not matched to the step that gives it");
    check(!/[{}]/.test(await page.locator(".rt-editor__rows").innerText()), "braces are shown in the routine's rows");
    // A step that uses a value nothing gives says so, and the fix is a tap.
    await what.fill("Order the {tasks}");
    await tap(page, page.getByRole("button", { name: "Add step" }));
    await tap(page, page.locator('[aria-label="Nothing gives tasks yet"]').getByRole("button", { name: "This step gives it" }));
    await page.locator(".rt-row", { hasText: "gives tasks" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator('[aria-label="Nothing gives tasks yet"]').count()), "the warning stayed after its fix");
    // A value given above is one a For each can go over.
    await tap(page, page.getByRole("button", { name: "Add another kind of step" }));
    await tap(page, page.locator(".v-list-item", { hasText: "For each" }));
    await page.locator(".v-dialog .v-radio", { hasText: "steps, given above" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Cancel" }));
    // A step is opened by tapping it: its actions are buttons, and a decision's options are set in the step itself.
    await tap(page, page.getByRole("button", { name: "Change State objective" }));
    const open = page.locator(".rt-open");
    await open.getByRole("button", { name: "Remove" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.getByText(/Make it a wait|Mark as an action|Carry from round/).count()), "a removed feature is still offered");
    await open.getByLabel(/^Chosen from/).fill("Ship it\nKeep going");
    await tap(page, open.getByRole("button", { name: "Done" }));
    await page.locator(".rt-row", { hasText: "choose: Ship it / Keep going" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator(".rt-open").count()), "the step stayed open after Done");
    await goHome(page);
    check((await pickUp(page)).some((r) => /Editing: \d+ unsaved changes/.test(r)), `expected the draft on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Cancel edit" }));
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft is still listed after Cancel edit");
  },

  "an edit that adds a For each, walked away from, is listed on Home and cancelled there": async (page) => {
    await newRoutine(page, "Edit the photos", ["List the photos"]);
    await giveValue(page, "List the photos", "photos");
    await tap(page, page.getByRole("button", { name: "Add another kind of step" }));
    await tap(page, page.locator(".v-list-item", { hasText: "For each" }));
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Add" }));
    await page.locator(".rt-row", { hasText: "For each photo in photos" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    // (Three: the step, the value it gives, and the For each. Revision 92: a value is given back only when the person says so.)
    check((await pickUp(page)).some((r) => /Editing: 3 unsaved changes/.test(r)), `expected the draft on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    check((await pickUp(page)).some((r) => /Editing: 3 unsaved changes/.test(r)), "the draft did not survive a reload");
    // It opens where it is edited, with its Cancel there too.
    await tap(page, page.locator(".home-loops__row", { hasText: "Edit the photos" }));
    // (Revision 100: it reopens as lines, the For each read as its loop.)
    await page.locator(".nl-line", { hasText: "For every photo" }).waitFor({ state: "visible", timeout: 8000 });
    check(await page.getByRole("button", { name: "Cancel" }).count(), "no Cancel where the draft opens");
    await goHome(page);
    await tap(page, page.getByRole("button", { name: "Cancel edit" }));
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft is still listed after Cancel edit");
    await page.reload();
    await page.waitForTimeout(800);
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft came back after a reload");
  },

  // Revision 125: every place steps are typed as lines is the one steps editor (StepsEditor), read in the notation.
  "a step broken down in Routines' Steps view is written in the steps editor: Cancel changes nothing, a For every is kept, left halfway it is ended from Home": async (page) => {
    await newRoutine(page, "Read a book", ["Pick a book", "Read it"]);
    await giveValue(page, "Pick a book", "book");
    const openBreakDown = async () => {
      await tap(page, page.getByRole("button", { name: "Change Read it" }));
      await tap(page, page.locator(".rt-open").getByRole("button", { name: "Break it down" }));
    };
    const LINES = "Break {book} into {chunks}\nFor every chunk:\n  Write its {main idea}";
    await openBreakDown();
    const dialog = page.locator(".v-dialog");
    const box = dialog.getByLabel("The smaller steps");
    await box.fill(LINES);
    check(await dialog.locator(".cm-content .cm-ms-declared").count(), "the box is not the steps editor (no values marked)");
    check(!(await dialog.locator(".steps-editor__problems li").count()), "a value given above was flagged");
    check(await dialog.getByRole("button", { name: "Indent" }).count(), "the steps editor has no Indent for a phone");
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    check(!(await page.getByText("Write its main idea").count()), "Cancel broke the step down");
    await openBreakDown();
    await dialog.getByLabel("The smaller steps").fill(LINES);
    await tap(page, dialog.getByRole("button", { name: "Break down" }));
    await page.getByText("Write its main idea").first().waitFor({ state: "attached", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Editing/.test(r)), `the unsaved break down is not on Home: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Read a book" }));
    await tap(page, page.getByRole("button", { name: "Save" }));
    await page.reload();
    await page.waitForTimeout(800);
    await page.locator(".rt-mode").getByRole("button", { name: "Steps", exact: true }).click().catch(() => {});
    await page.getByText("Write its main idea").first().waitFor({ state: "attached", timeout: 8000 });
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  "a goal's step split in the steps editor: backed out of, nothing changes; a For every kept, the goal is on its first line": async (page) => {
    await startGoal(page, "A song for my sister");
    const step = page.locator(".goals__step .goals__words").first();
    const first = await step.innerText();
    const dialog = page.locator(".v-dialog");
    const open = async () => {
      await tap(page, page.getByRole("button", { name: "More for this goal" }));
      await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Change how this goes" }));
      await tap(page, dialog.getByText("Split it into smaller steps"));
    };
    await open();
    const box = dialog.getByLabel("The smaller steps");
    await box.waitFor({ state: "visible", timeout: 8000 });
    const was = await box.locator(".cm-line").evaluateAll((ls) => ls.map((l) => l.textContent).join("\n"));
    check(was.trim().length > 0, "the step's own words are not the first line");
    await box.fill(`${was.trim()}\nList {examples} like it\nFor every example:\n  Say what works in it`);
    await tap(page, dialog.getByRole("button", { name: "Cancel" }));
    check((await step.innerText()) === first, "a split backed out of changed the step");
    await open();
    await dialog.getByLabel("The smaller steps").fill(`${was.trim()}\nList {examples} like it\nFor every example:\n  Say what works in it`);
    await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
    await dialog.locator(".goals__row--changed", { hasText: "For each example in examples" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, dialog.getByRole("button", { name: "Keep" }));
    await page.waitForTimeout(400);
    check((await step.innerText()) === first, `the goal is not on the first smaller step: ${await step.innerText()}`);
    await goHome(page);
    check((await pickUp(page)).length === 1, `expected the goal's one row, saw ${JSON.stringify(await pickUp(page))}`);
  },

  "steps written with a For every in ThinkPad's reply come back to Focus as that loop; discarded, nothing is added": async (page) => {
    const reply = async () => {
      await askFromStep(page, "Think it through in ThinkPad");
      await page.waitForURL(/thinkpad/, { timeout: 8000 });
      const box = page.getByLabel("Steps, one per line");
      await box.waitFor({ state: "visible", timeout: 8000 });
      await box.fill("Pick the {parts}\nFor every part:\n  Write its opening line");
      check(await page.locator(".decompose-panel .cm-ms-declared").count(), "the reply's steps are not in the steps editor");
      await tap(page, page.getByRole("button", { name: /Send back to Focus · 2 steps/ }));
      await page.waitForURL(/focus/, { timeout: 8000 });
      await page.getByText("Steps from ThinkPad").waitFor({ state: "visible", timeout: 8000 });
      check(/Write its opening line/.test(await page.locator(".return-steps").innerText()), "the lines under the For every are not shown");
    };
    await newFocus(page, "Outline the talk");
    await reply();
    await tap(page, page.getByRole("button", { name: "Discard" }));
    check(!(await page.getByText("Write its opening line").count()), "a discarded reply added steps");
    await goHome(page);
    check(!(await pickUp(page)).some((r) => /aiting on/.test(r)), `still waiting: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Outline the talk" }));
    await page.locator(".srun-focus", { hasText: "Outline the talk" }).waitFor({ state: "visible", timeout: 8000 });
    await reply();
    await tap(page, page.getByRole("button", { name: /^Start 2 steps/ }));
    await page.locator(".srun-focus", { hasText: "Pick the" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Outline the talk|Pick the/.test(r)), `the run is not on Home: ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: /Outline the talk|Pick the/ }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  "a run taken into an In any order block and walked away from is picked up from Home and ended": async (page) => {
    await newRoutine(page, "Send the prints", ["Print them"]);
    await tap(page, page.getByRole("button", { name: "Add another kind of step" }));
    await tap(page, page.locator(".v-list-item", { hasText: "In any order" }));
    // (Revision 125: the parts are typed in the steps editor; a For every can't be a part, and Add waits.)
    const parts = page.locator(".v-dialog").getByLabel("Its parts");
    await parts.fill("Email Ann\nFor every print:\n  Sign it");
    await page.locator(".rt-sheet__problem").waitFor({ state: "visible", timeout: 8000 });
    check(await page.locator(".v-dialog").getByRole("button", { name: "Add" }).isDisabled(), "a For every was taken as a part");
    await parts.fill("Email Ann\nEmail Bo");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Add" }));
    await tap(page, page.getByRole("button", { name: "Save" }));
    await tap(page, page.getByRole("button", { name: "Start" }));
    await page.locator(".srun-focus", { hasText: "Print them" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: /^Next/ }));
    await tap(page, page.locator(".srun-part", { hasText: "Email Bo" }));
    await page.locator(".srun-focus", { hasText: "Email Bo" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Running: Email Bo/.test(r)), `expected the run inside the part, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    await tap(page, page.locator(".home-loops__row", { hasText: "Send the prints" }));
    await page.locator(".srun-focus", { hasText: "Email Bo" }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  // Threads (Revision 121): a focus broken down "In any order:" — each line a thread; one parked with a note of where
  // you left off, another left halfway; walked away from, reloaded, picked up from Home on the threads, and ended.
  "a focus broken into threads, one parked and one left halfway, is picked up from Home on its threads and ended": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Resolve the open issues");
    await field.press("Enter");
    await cardMove(page, "Break down");
    const view = page.getByRole("dialog", { name: "Break down" });
    await smallerSteps(page).waitFor({ state: "visible", timeout: 8000 });
    await smallerSteps(page).fill(["In any order:", "  Login loops after sleep", "  Export crashes on images"].join("\n"));
    await page.waitForTimeout(300);
    check(!(await view.locator(".break-down__problems li").count()), "In any order lines were flagged in Break down");
    await tap(page, view.getByRole("button", { name: "Start the first smaller step" }));
    // Start goes into the block: its threads, none started.
    const threads = page.getByRole("group", { name: "Threads" });
    await threads.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, threads.locator(".srun-thread", { hasText: "Login loops after sleep" }));
    await cardMove(page, "Park…");
    // Cancel backs out of parking with nothing changed.
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    check(!(await threads.count()), "Cancel on Park left the thread");
    await cardMove(page, "Park…");
    await page.getByLabel("Where you left off").fill("Timer fires late after sleep");
    await tap(page, page.locator(".srun-park").getByRole("button", { name: "Park" }));
    await threads.waitFor({ state: "visible", timeout: 8000 });
    check(/parked/.test(await threads.innerText()) && /Timer fires late after sleep/.test(await threads.innerText()), "the parked thread does not show its note");
    // Another thread taken up and walked away from halfway.
    await tap(page, threads.locator(".srun-thread", { hasText: "Export crashes on images" }));
    await goHome(page);
    check((await pickUp(page)).some((r) => /Running: Export crashes on images/.test(r)), `expected the run inside its thread on Pick up, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    await tap(page, page.locator(".home-loops__row", { hasText: "Resolve the open issues" }));
    // Back to every thread: the one left halfway is put down, the parked one keeps its note.
    await tap(page, page.getByRole("button", { name: "Threads", exact: true }));
    await threads.waitFor({ state: "visible", timeout: 8000 });
    check(/Timer fires late after sleep/.test(await threads.innerText()), "the parked note was lost across a reload");
    // Taken up again, the note is read on the way back in.
    await tap(page, threads.locator(".srun-thread", { hasText: "Login loops after sleep" }));
    await page.getByLabel("Where you left off").waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  // Revision 123: Park in the Document view — a thread put down with a note from the step written in the document;
  // Cancel backs out with nothing changed; the parked thread keeps its note on the threads, and the run ends from Home.
  "a thread parked from the Document view keeps its note, and one backed out of is left as it was": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Resolve the open issues");
    await field.press("Enter");
    await cardMove(page, "Break down");
    await smallerSteps(page).waitFor({ state: "visible", timeout: 8000 });
    await smallerSteps(page).fill(["In any order:", "  Login loops after sleep", "  Export crashes on images"].join("\n"));
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("dialog", { name: "Break down" }).getByRole("button", { name: "Start the first smaller step" }));
    const threads = page.getByRole("group", { name: "Threads" });
    await tap(page, threads.locator(".srun-thread", { hasText: "Login loops after sleep" }));
    await tap(page, page.getByRole("button", { name: "Document", exact: true }));
    const step = page.getByRole("region", { name: "The step you are on" });
    await step.waitFor({ state: "visible", timeout: 8000 });
    await tap(page, step.getByRole("button", { name: "Park…" }));
    await tap(page, step.getByRole("button", { name: "Cancel" }));
    check(!(await threads.count()) && (await step.innerText()).includes("Login loops after sleep"), "Cancel on Park left the thread");
    await tap(page, step.getByRole("button", { name: "Park…" }));
    await step.getByLabel("Where you left off").fill("Timer fires late after sleep");
    await tap(page, step.getByRole("button", { name: "Park", exact: true }));
    await threads.waitFor({ state: "visible", timeout: 8000 });
    check(/parked/.test(await threads.innerText()) && /Timer fires late after sleep/.test(await threads.innerText()), "the thread parked from the document does not show its note");
    await goHome(page);
    await page.reload();
    await page.waitForTimeout(800);
    await tap(page, page.locator(".home-loops__row", { hasText: "Resolve the open issues" }));
    await threads.waitFor({ state: "visible", timeout: 8000 });
    check(/Timer fires late after sleep/.test(await threads.innerText()), "the note was lost across a reload");
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  // Revision 122: the card is the step and Next. The steps ahead are peeked under it; tapping one pulls it (and those
  // before it) in, and one Next takes them all. The run's values are behind a chip that opens a sheet. A chunk pulled in
  // and walked away from is not kept: the run is where it was, and ends from Home.
  "a chunk pulled in takes its steps with one Next, and one pulled in and walked away from leaves the run where it was": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Test the release");
    await field.press("Enter");
    await cardMove(page, "Break down");
    await smallerSteps(page).waitFor({ state: "visible", timeout: 8000 });
    await smallerSteps(page).fill(["List the {features}", "For every feature:", "  Assert happy path", "  Assert edge cases", "  Note what broke", "Write it up"].join("\n"));
    await page.waitForTimeout(300);
    await tap(page, page.getByRole("button", { name: "Start the first smaller step" }));
    const list = page.getByRole("group", { name: "The list features" });
    await list.waitFor({ state: "visible", timeout: 8000 });
    await list.getByLabel("features 1").fill("Login redirect");
    await list.getByLabel("features 1").press("Enter");
    await list.getByLabel("features 2").fill("Alert coloring");
    await tap(page, page.getByRole("button", { name: "Next", exact: true }));
    await page.locator(".srun-focus", { hasText: "Assert happy path" }).waitFor({ state: "visible", timeout: 8000 });
    // The moves are not on the card; the values are behind the chip, and its sheet closes.
    const card = page.locator(".srun-note");
    check(!(await card.getByRole("button", { name: "Break down" }).count()), "Break down is still a button on the card");
    check(!(await card.locator(".srun-values").count()), "the values row is still on the card");
    await tap(page, card.locator(".srun-values-chip"));
    const sheet = page.getByRole("dialog", { name: "This run's values" });
    await sheet.waitFor({ state: "visible", timeout: 8000 });
    check(/Login redirect/.test(await sheet.innerText()) && /Alert coloring/.test(await sheet.innerText()), "the sheet does not list the features");
    await tap(page, sheet.getByRole("button", { name: "Close" }));
    await sheet.waitFor({ state: "hidden", timeout: 8000 });
    // Peeked: the rest of this item, never the next item's steps or what comes after the For every.
    const ahead = page.getByRole("list", { name: "Steps ahead" });
    const peeked = (await ahead.locator("button").allInnerTexts()).map((t) => t.trim());
    check(JSON.stringify(peeked) === JSON.stringify(["Assert edge cases", "Note what broke"]), `peeked ${JSON.stringify(peeked)}`);
    // Pulled in, then let go of: Next is this step alone again.
    await tap(page, ahead.locator("button", { hasText: "Note what broke" }));
    await page.getByRole("button", { name: "Next: 3 steps done" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, ahead.locator("button", { hasText: "Assert edge cases" }));
    await page.getByRole("button", { name: "Next: 2 steps done" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, ahead.locator("button", { hasText: "Assert edge cases" }));
    await page.getByRole("button", { name: "Next", exact: true }).waitFor({ state: "visible", timeout: 8000 });
    // Pulled in and taken: one Next, and the run is on the next feature's first step.
    await tap(page, ahead.locator("button", { hasText: "Note what broke" }));
    await tap(page, page.getByRole("button", { name: "Next: 3 steps done" }));
    await page.locator(".srun-each", { hasText: "Alert coloring" }).waitFor({ state: "visible", timeout: 8000 });
    check(/Assert happy path/.test(await page.locator(".srun-focus").innerText()), "the chunk did not land on the next feature's first step");
    // Pulled in and walked away from: nothing is taken.
    await tap(page, ahead.locator("button", { hasText: "Note what broke" }));
    await goHome(page);
    check((await pickUp(page)).some((r) => /Test the release|Assert happy path/.test(r)), `the run is not on Pick up: ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    await tap(page, page.locator(".home-loops__row", { hasText: /Test the release|Assert happy path/ }));
    await page.locator(".srun-each", { hasText: "Alert coloring" }).waitFor({ state: "visible", timeout: 8000 });
    check(/Assert happy path/.test(await page.locator(".srun-focus").innerText()), "walking away took the chunk");
    await page.getByRole("button", { name: "Next", exact: true }).waitFor({ state: "visible", timeout: 8000 });
    await endRun(page);
    await assertEveryRowCanBeEnded(page);
  },

  "a focus that asked the library for a routine and was walked away from stops waiting from Home": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Plan the move");
    await field.press("Enter");
    await cardMove(page, "Break down");
    await tap(page, page.locator(".composer-sources__pick"));
    await page.getByRole("button", { name: "Use this routine" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Waiting on Routines/.test(r)), `expected a Waiting on Routines row, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Stop waiting" }));
    check(!(await pickUp(page)).some((r) => /Waiting on/.test(r)), "still waiting after Stop waiting");
    // Asked again and answered: the routine runs at the step that asked.
    await tap(page, page.locator(".home-loops__row", { hasText: "Plan the move" }));
    await cardMove(page, "Break down");
    await tap(page, page.locator(".composer-sources__pick"));
    await tap(page, page.locator(".v-radio", { hasText: "Plan execution" }), { at: "start" });
    await tap(page, page.getByRole("button", { name: "Use this routine" }));
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: /^Start/ }));
    await page.locator(".srun-focus", { hasText: "State the outcome to reach, with its date" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check(!(await pickUp(page)).some((r) => /Waiting on/.test(r)), `still waiting: ${JSON.stringify(await pickUp(page))}`);
  },

  "the library's workflows are brought in as routines once, and the old database is left as it was": async (page) => {
    await page.goto(`${BASE}/mindstream-icon.svg`);
    const workflows = require("../src/runbook/fixtures/workflows/workflows.json").workflows;
    await page.evaluate((records) => new Promise((resolve, reject) => {
      localStorage.setItem("mindstream.workflows.seeded", "1");
      const open = indexedDB.open("mindstream_workflows", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("workflowsV1", { keyPath: "id" });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction("workflowsV1", "readwrite");
        for (const r of records) if (r.id !== undefined) tx.objectStore("workflowsV1").put(r);
        tx.oncomplete = () => { open.result.close(); resolve(); };
      };
    }), workflows);
    const oldDb = () => page.evaluate(() => new Promise((resolve) => {
      const open = indexedDB.open("mindstream_workflows");
      open.onsuccess = () => {
        const all = open.result.transaction("workflowsV1").objectStore("workflowsV1").getAll();
        all.onsuccess = () => { const v = open.result.version; open.result.close(); resolve(JSON.stringify({ v, records: all.result, seeded: localStorage.getItem("mindstream.workflows.seeded") })); };
      };
    }));
    const before = await oldDb();
    const names = async () => page.locator(".rt-lib__name").allInnerTexts();
    await page.goto(`${BASE}/workflows`);
    await page.locator(".rt-lib__name").first().waitFor({ state: "visible", timeout: 8000 });
    const first = await names();
    const want = ["Clarify the problem", "Clarify the problem (2)", "Pack for a trip", "Untitled workflow", "Weekly review"];
    check(JSON.stringify(first) === JSON.stringify(want), `brought in: ${JSON.stringify(first)}`);
    await page.reload();
    await page.locator(".rt-lib__name").first().waitFor({ state: "visible", timeout: 8000 });
    check(JSON.stringify(await names()) === JSON.stringify(want), `brought in again after a reload: ${JSON.stringify(await names())}`);
    check((await oldDb()) === before, "the old workflows database changed");
    // A decision written as expects "call" is a step that gives a value, with its choices.
    await tap(page, page.locator(".rt-lib__row").first()); // "Clarify the problem", first by name
    await page.locator(".rt-row", { hasText: "choose: Ask someone / Try it / Read up" }).waitFor({ state: "visible", timeout: 8000 });
    check(/vague, overloaded/.test(await page.locator(".rt-editor__gap").innerText()), "the gap line was not kept");
    await goHome(page);
    check(!(await pickUp(page)).length, `Home lists something: ${JSON.stringify(await pickUp(page))}`);
  },

  // Runbook merge, slice 5: a run's step asks another tool; replies land as content; the shell's records moved; time.
  "a step that asked ThinkPad and was walked away from waits on Home, and stops waiting from there": async (page) => {
    await newFocus(page, "Plan the talk");
    await askFromStep(page, "Think it through in ThinkPad");
    await page.waitForURL(/thinkpad/, { timeout: 8000 });
    await page.locator("#reply-words").waitFor({ state: "attached", timeout: 8000 });
    await goHome(page);
    const rows = await pickUp(page);
    check(rows.some((r) => /Waiting on ThinkPad/.test(r)), `expected a Waiting on ThinkPad row, saw ${JSON.stringify(rows)}`);
    check(rows.some((r) => /Running: Plan the talk · waiting on ThinkPad/.test(r)), `the run does not say what it waits on: ${JSON.stringify(rows)}`);
    await page.reload();
    await page.waitForTimeout(800);
    check((await pickUp(page)).some((r) => /Waiting on ThinkPad/.test(r)), "the wait did not survive a reload");
    await tap(page, page.getByRole("button", { name: "Stop waiting" }));
    const after = await pickUp(page);
    check(!after.some((r) => /aiting on/.test(r)), `still waiting after Stop waiting: ${JSON.stringify(after)}`);
  },

  "a step that asked ThinkPad is answered later: the words and the link land on the step, one tap there and back": async (page) => {
    await newFocus(page, "Outline the talk");
    await askFromStep(page, "Think it through in ThinkPad");
    await page.waitForURL(/thinkpad/, { timeout: 8000 });
    await goHome(page);
    // Later: from the run, the waiting step opens the pad that answers it.
    await tap(page, page.locator(".home-loops__row", { hasText: "Outline the talk" }));
    const chip = page.locator(".srun-ask", { hasText: "Waiting on ThinkPad" });
    await chip.waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "1-waiting-step");
    await tap(page, chip, { at: "start" });
    await page.waitForURL(/thinkpad/, { timeout: 8000 });
    await page.locator("#reply-words").waitFor({ state: "attached", timeout: 8000 });
    await page.locator("#reply-words").fill("Three parts: the problem, the turn, the ask.\nOpen with the bus story.");
    await page.locator("#reply-link").fill("https://example.com/talk-notes");
    await page.locator('input[aria-label="Its name"]').fill("Talk notes");
    await tap(page, page.getByRole("button", { name: /Send back to Focus/ }));
    // Back on the run, at the step that asked, with what came back as content.
    await page.waitForURL(/focus/, { timeout: 8000 });
    const given = page.locator(".srun-given", { hasText: "From ThinkPad" });
    await given.waitFor({ state: "visible", timeout: 8000 });
    check(/Open with the bus story/.test(await given.innerText()), "the reply's words are not on the step");
    check((await given.locator('a[href="https://example.com/talk-notes"]').count()) === 1, "the link does not open");
    await shot(page, "2-reply-artifact-on-card");
    await goHome(page);
    const rows = await pickUp(page);
    check(!rows.some((r) => /aiting on/.test(r)), `still waiting: ${JSON.stringify(rows)}`);
    await page.reload();
    await page.waitForTimeout(600);
    await tap(page, page.locator(".home-loops__row", { hasText: "Outline the talk" }));
    await page.locator(".srun-given", { hasText: "From ThinkPad" }).waitFor({ state: "visible", timeout: 8000 });
  },

  "a step's request turned down comes back to the run and leaves nothing waiting": async (page) => {
    await newFocus(page, "Plan the move");
    await askFromStep(page, "Choose a routine in Routines");
    await page.getByRole("button", { name: "Use this routine" }).waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    await page.waitForURL(/focus/, { timeout: 8000 });
    await page.locator(".srun-focus", { hasText: "Plan the move" }).waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator(".srun-ask").count()), "the step still shows a wait");
    await goHome(page);
    const rows = await pickUp(page);
    check(!rows.some((r) => /aiting on/.test(r)), `still waiting: ${JSON.stringify(rows)}`);
  },

  "a focus request from ThinkPad finished with a link lands in the thread as content": async (page) => {
    await padWithThread(page);
    await focusOnThis(page);
    await tap(page, page.getByRole("button", { name: "Start focus" }));
    await page.locator(".srun-focus").waitFor({ state: "visible", timeout: 8000 });
    await tap(page, page.getByRole("button", { name: "More for this step" }));
    await tap(page, page.getByRole("menuitem", { name: "Keep words or a link" }).or(page.locator(".v-list-item", { hasText: "Keep words or a link" })));
    await page.locator(".v-dialog textarea").first().fill("Weigh in on Mondays only.");
    await page.getByLabel("Where: a link, or a place in words").fill("https://example.com/plan");
    await page.getByLabel("Link name (optional)").fill("The plan");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Keep" }));
    await tap(page, page.getByRole("button", { name: /^Done/ }));
    await page.waitForTimeout(600);
    await goHome(page);
    await tap(page, page.locator(".home-loops__row", { hasText: "Leave-halfway check" }).or(page.locator(".home-loops__row").first()));
    await page.locator(".ProseMirror", { hasText: "From Focus" }).first().waitFor({ state: "visible", timeout: 8000 });
    const text = await page.locator(".ProseMirror").first().innerText();
    check(/Weigh in on Mondays only/.test(text) && /The plan/.test(text), `the reply did not land as content: ${text}`);
    await shot(page, "3-reply-in-thinkpad");
    // Landed once: opened again after a reload, it is not written again.
    await page.reload();
    await goHome(page);
    await tap(page, page.locator(".home-loops__row", { hasText: "Leave-halfway check" }).or(page.locator(".home-loops__row").first()));
    await page.locator(".ProseMirror", { hasText: "From Focus" }).first().waitFor({ state: "visible", timeout: 8000 });
    await page.waitForTimeout(800);
    const again = await page.locator(".ProseMirror").first().innerText();
    check((again.match(/From Focus/g) ?? []).length <= 1, "the reply landed twice");
  },

  "requests and the shelf in localStorage move into the runbook once, and the old keys are left as they were": async (page) => {
    await page.goto(`${BASE}/mindstream-icon.svg`);
    const blob = JSON.stringify({ schemaVersion: 1, handoffs: [
      { id: "ho:old:1", createdAt: "2026-11-20T10:00:00.000Z", kind: "request", text: "Old ask", context: [], want: "step-through", replyTo: { tool: "thinkpad", ref: "gone-thread" }, tag: null, to: { tool: "focus" }, consumedAt: null, reply: null },
    ] });
    const shelf = JSON.stringify([{ id: "shelf:old", text: "Call the framer", from: "focus", at: "2026-11-20T10:00:00.000Z" }]);
    await page.evaluate(([b, s]) => { localStorage.setItem("mindstream.handoffs.v1", b); localStorage.setItem("mindstream.shelf", s); }, [blob, shelf]);
    await goHome(page);
    check((await pickUp(page)).some((r) => /Waiting on Focus/.test(r)), `the old request was not brought in: ${JSON.stringify(await pickUp(page))}`);
    check(/Call the framer/.test(await page.locator('section[aria-label="Shelf"]').innerText()), "the shelf was not brought in");
    await page.reload();
    await page.waitForTimeout(800);
    check((await pickUp(page)).filter((r) => /Waiting on Focus/.test(r)).length === 1, "brought in twice");
    // Ended here, it stays ended: the old key is not read again.
    await tap(page, page.getByRole("button", { name: "Stop waiting" }));
    await tap(page, page.getByRole("button", { name: "Remove from the shelf" }));
    await page.reload();
    await page.waitForTimeout(800);
    check(!(await pickUp(page)).some((r) => /Waiting on/.test(r)), "the old request came back");
    check(!(await page.locator('section[aria-label="Shelf"]').count()), "the shelf item came back");
    const kept = await page.evaluate(() => [localStorage.getItem("mindstream.handoffs.v1"), localStorage.getItem("mindstream.shelf")]);
    check(kept[0] === blob && kept[1] === shelf, "the old localStorage keys were changed");
  },

  "time turned on and a sitting left open is closed at the run's last touch, and Home still lists the run": async (page) => {
    await page.goto(`${BASE}/focus`);
    await tap(page, page.locator('[aria-label="Focus settings"]'));
    await tap(page, page.getByLabel("Record time on runs"));
    await shot(page, "4-setting");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Close" }));
    await newFocus(page, "Sand the shelf", { from: "here" });
    check(!(await page.locator(".srun-note").innerText()).match(/\bmin\b/), "time is shown while working");
    await page.waitForTimeout(600);
    const runs = () => page.evaluate(() => new Promise((resolve) => {
      const open = indexedDB.open("mindstream_runbook");
      open.onsuccess = () => {
        const all = open.result.transaction("runs").objectStore("runs").getAll();
        all.onsuccess = () => { open.result.close(); resolve(all.result); };
      };
    }));
    const [run] = (await runs()).filter((r) => !r.endedAt);
    check(run?.sittings?.length === 1 && !run.sittings[0].to, `no open sitting: ${JSON.stringify(run?.sittings)}`);
    // Walked away for two hours (the run last touched then), and the app opened again.
    const touched = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    await page.evaluate(([id, t]) => new Promise((resolve) => {
      const open = indexedDB.open("mindstream_runbook");
      open.onsuccess = () => {
        const tx = open.result.transaction("runs", "readwrite");
        const store = tx.objectStore("runs");
        const get = store.get(id);
        get.onsuccess = () => {
          const r = get.result;
          store.put({ ...r, touchedAt: t, sittings: [{ ...r.sittings[0], from: new Date(Date.parse(t) - 600000).toISOString() }] });
        };
        tx.oncomplete = () => { open.result.close(); resolve(); };
      };
    }), [run.id, touched]);
    await goHome(page);
    check((await pickUp(page)).some((r) => /Sand the shelf/.test(r)), "the run is not on Home");
    const [after] = (await runs()).filter((r) => r.id === run.id);
    check(after.sittings[0].to === touched && after.sittings[0].cut === true, `not closed at the last touch: ${JSON.stringify(after.sittings)}`);
  },
  // Runbook merge, slice 6: Import and export, reached from Home's ⋯; Bring in adds beside what is here.
  "Home's menu opens Import, and a backup chosen there then walked away from writes nothing": async (page) => {
    await goHome(page);
    await tap(page, page.getByRole("button", { name: "More" }));
    await page.locator(".v-overlay--active .v-list-item", { hasText: "Export a backup" }).waitFor({ state: "visible", timeout: 8000 });
    await shot(page, "1-home-menu");
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Import a runbook backup" }));
    await page.waitForURL(/\/data$/, { timeout: 8000 });
    check(/Import and export/.test(await page.locator("h1").innerText()), "the page is not called Import and export");
    const stored = page.locator('[data-test="runbook-stored"]');
    const before = await stored.innerText();
    await chooseRunbookBackup(page, "p90-backup.json");
    await goHome(page);
    check(!(await pickUp(page)).length, `Home lists something: ${JSON.stringify(await pickUp(page))}`);
    // Back in: no preview, nothing written. And Back leads home.
    await tap(page, page.getByRole("button", { name: "More" }));
    await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Import a runbook backup" }));
    await stored.waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator('[aria-label="Import preview"]').count()), "the preview is still there after walking away");
    check((await stored.innerText()) === before, `something was written: ${await stored.innerText()}`);
    await tap(page, page.getByRole("button", { name: "Back" }));
    await page.waitForURL((u) => new URL(u).pathname === "/", { timeout: 8000 });
  },

  "a backup brought in beside a run and its request keeps both, and one Undo takes back all it brought": async (page) => {
    await newFocus(page, "Tidy the desk");
    await askFromStep(page, "Think it through in ThinkPad");
    await page.waitForURL(/thinkpad/, { timeout: 8000 });
    await goHome(page);
    const rowsBefore = await pickUp(page);
    check(rowsBefore.some((r) => /Waiting on ThinkPad/.test(r)), `expected a request on Home: ${JSON.stringify(rowsBefore)}`);
    await page.goto(`${BASE}/data`);
    const stored = page.locator('[data-test="runbook-stored"]');
    await stored.waitFor({ state: "visible", timeout: 8000 });
    const before = await stored.innerText();
    await chooseRunbookBackup(page, "p90-backup.json");
    check(/^Adds 3 routines and \d+ runs\.$/.test(await page.locator('[data-test="runbook-adds"]').innerText()), "the preview does not say what it adds");
    check(/Nothing here is removed/.test(await page.locator('[aria-label="Import preview"]').innerText()), "the preview does not say nothing is removed");
    await shot(page, "2-import-preview");
    await tap(page, page.getByRole("button", { name: "Bring in" }));
    const after = await stored.innerText();
    check(after !== before && /Stored: \d+ routines/.test(after), `not brought in: ${after}`);
    await shot(page, "3-brought-in");
    await goHome(page);
    const rowsAfter = await pickUp(page);
    check(rowsAfter.some((r) => /Waiting on ThinkPad/.test(r)) && rowsAfter.some((r) => /Tidy the desk/.test(r)), `Mindstream's own work is gone: ${JSON.stringify(rowsAfter)}`);
    // Undo, on the page right after Bring in.
    await page.goto(`${BASE}/data`);
    await chooseRunbookBackup(page, "p115-backup.json");
    const mid = await stored.innerText();
    await tap(page, page.getByRole("button", { name: "Bring in" }));
    await tap(page, page.getByRole("button", { name: "Undo" }));
    check((await stored.innerText()) === mid, `Undo did not take it all back: ${await stored.innerText()} (was ${mid})`);
    await page.reload();
    await stored.waitFor({ state: "visible", timeout: 8000 });
    check((await stored.innerText()) === mid, `after a reload: ${await stored.innerText()} (was ${mid})`);
    await goHome(page);
    check((await pickUp(page)).some((r) => /Waiting on ThinkPad/.test(r)), "the request went with the Undo");
  },

  "an export brought into a fresh profile loses nothing, and none of the starter routines is there twice": async (page) => {
    await newFocus(page, "Water the plants");
    await page.goto(`${BASE}/data`);
    await chooseRunbookBackup(page, "p115-backup.json");
    await tap(page, page.getByRole("button", { name: "Bring in" }));
    await goHome(page);
    await tap(page, page.getByRole("button", { name: "More" }));
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 8000 }),
      tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: "Export a backup" })),
    ]);
    const file = require("node:path").join(require("node:os").tmpdir(), `ms-export-${Date.now()}.json`);
    await download.saveAs(file);
    const text = require("node:fs").readFileSync(file, "utf8");
    const exported = JSON.parse(text);
    check(exported.app === "wanderment" && exported.mindstream?.version === 1 && exported.data?.version === 2, "the export is not a versioned backup");
    const original = await dumpRunbook(page);
    for (const k of ["routines", "runs", "threads", "activities"]) {
      check(JSON.stringify(sorted(Object.values(exported.data[k]))) === JSON.stringify(sorted(original[k])), `the export's ${k} are not what is stored`);
    }
    for (const k of ["handoffs", "shelf"]) {
      check(JSON.stringify(sorted(Object.values(exported.mindstream[k]))) === JSON.stringify(sorted(original[k])), `the export's ${k} are not what is stored`);
    }

    const fresh = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    try {
      const p2 = await fresh.newPage();
      await goHome(p2); // a new profile: its starter routines are brought in
      await p2.goto(`${BASE}/data`);
      const [chooser] = await Promise.all([p2.waitForEvent("filechooser", { timeout: 8000 }), tap(p2, p2.getByRole("button", { name: "Import a runbook backup" }))]);
      await chooser.setFiles(file);
      await p2.locator('[aria-label="Import preview"]').waitFor({ state: "visible", timeout: 8000 });
      check(!(await p2.locator('[data-test="runbook-renamed"]').count()), "a starter routine would be there twice");
      await tap(p2, p2.getByRole("button", { name: "Bring in" }));
      await p2.waitForTimeout(500);
      const restored = await dumpRunbook(p2);
      for (const k of ["routines", "runs", "threads", "activities", "handoffs", "shelf"]) {
        check(JSON.stringify(sorted(restored[k])) === JSON.stringify(sorted(original[k])), `the round trip changed ${k}`);
      }
    } finally {
      await fresh.close();
      require("node:fs").rmSync(file, { force: true });
    }
  },

  "a backup brought in twice adds nothing the second time": async (page) => {
    await chooseRunbookBackup(page, "p115-backup.json");
    await tap(page, page.getByRole("button", { name: "Bring in" }));
    const stored = page.locator('[data-test="runbook-stored"]');
    const once = await stored.innerText();
    await chooseRunbookBackup(page, "p115-backup.json");
    check(/^Nothing to bring in/.test(await page.locator('[data-test="runbook-adds"]').innerText()), "the second preview offers something");
    check(/already here/.test(await page.locator('[data-test="runbook-matches"]').innerText()), "the second preview does not say what matches");
    check(await page.getByRole("button", { name: "Bring in" }).isDisabled(), "Bring in is offered for nothing");
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    check((await stored.innerText()) === once, `something changed: ${await stored.innerText()}`);
    // Another backup with names taken here: the preview names each rename.
    await chooseRunbookBackup(page, "p90-backup.json");
    const renamed = await page.locator('[data-test="runbook-renamed"]').innerText();
    check(/“Tidy the desk” as “Tidy the desk \(2\)”/.test(renamed) && /“Learn Spanish” as “Learn Spanish \(2\)”/.test(renamed), `renames not named: ${renamed}`);
    await shot(page, "2b-import-preview-renamed");
    await tap(page, page.getByRole("button", { name: "Cancel" }));
  },
};

/** Everything in the runbook's database, store by store, read in the page. */
function dumpRunbook(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open("mindstream_runbook");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const names = ["routines", "runs", "threads", "activities", "handoffs", "shelf"];
      const tx = db.transaction(names, "readonly");
      const out = {};
      for (const n of names) {
        const r = tx.objectStore(n).getAll();
        r.onsuccess = () => { out[n] = r.result; };
      }
      tx.oncomplete = () => { db.close(); resolve(out); };
    };
  }));
}

/** Records by id, for comparing two lists whatever their order. */
const sorted = (records) => [...records].sort((a, b) => String(a.id).localeCompare(String(b.id)));

/** In Focus: a new one-off focus with these words, running. */
async function newFocus(page, words, { from = "focus" } = {}) {
  if (from === "focus") await page.goto(`${BASE}/focus`);
  const field = page.locator(".session-runner textarea, .session-runner input").first();
  await field.waitFor({ state: "visible", timeout: 8000 });
  await field.fill(words);
  await field.press("Enter");
  await page.locator(".srun-focus", { hasText: words }).waitFor({ state: "visible", timeout: 8000 });
}

/** In a thread: ⋯, then Focus on this (Revision 56). */
async function focusOnThis(page) {
  await tap(page, page.getByRole("button", { name: "More for this thread" }));
  await tap(page, page.locator(".v-list-item", { hasText: "Focus on this" }));
}

/** On a run's card: Ask…, then one of the tools' verbs. */
async function askFromStep(page, label) {
  await tap(page, page.getByRole("button", { name: "More for this step" }));
  await tap(page, page.locator(".v-list-item", { hasText: "Ask…" }));
  await tap(page, page.locator(".ask-sheet__option", { hasText: label }));
}

/** A screenshot for the slice's report (E2E_SHOTS=<dir>), at phone size. */
async function shot(page, name) {
  if (!process.env.E2E_SHOTS) return;
  await page.waitForTimeout(400);
  await page.screenshot({ path: require("node:path").join(process.env.E2E_SHOTS, `${name}.png`) });
}

/** In a run's card: End, then confirm (End is final). */
async function endRun(page) {
  await page.locator('[aria-label="End run"]').waitFor({ state: "visible", timeout: 8000 });
  await tap(page, page.locator('[aria-label="End run"]'));
  await tap(page, page.getByRole("button", { name: "End it" }));
  await page.waitForTimeout(300);
}

/** In the routine library: New, named, with these steps added in its draft (left open, editing). */
async function newRoutine(page, name, steps) {
  await page.goto(`${BASE}/workflows`);
  await tap(page, page.getByRole("button", { name: "New", exact: true }));
  await page.getByLabel("What is it called?").fill(name);
  await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Make it" }));
  // (Revision 100: a routine opens as lines; these flows add their steps one by one, in Steps.)
  await tap(page, page.locator(".rt-mode").getByRole("button", { name: "Steps", exact: true }));
  for (const s of steps) {
    const add = page.getByLabel("New step: what to do");
    await add.fill(s);
    await add.press("Enter");
    await page.waitForTimeout(250);
  }
}

/** Goals: Start a goal through the wizard (aim, kind, the rest skipped), ending on the goal's first step. */
/** Revision 99: nothing picked out as too big, on to the step that says what came of it (ways are drilled into there). */
async function toDoIt(page) {
  const step = page.locator(".goals__step");
  await step.locator(".goals__words", { hasText: /^Pick out which steps of/ }).waitFor({ state: "visible", timeout: 8000 });
  await step.locator("textarea:not(.v-textarea__sizer)").first().fill("");
  await tap(page, step.getByRole("button", { name: "Next" }));
  await step.locator(".goals__words", { hasText: /^Describe what came of taking/ }).waitFor({ state: "visible", timeout: 8000 });
}

/**
 * Decision 11: Start a goal asks only for the aim. The goal opens on what done means, then the questions (none), the
 * guess (`guess`; null stops on the first step) and the plan (`plan`, Revision 98), then what is too big for one sitting. With a `way` (what is in the way, in the person's words), it is done directly
 * and Do it is drilled into: I'm not sure yet, what is in the way, and the way whose cue it is (Make it, Find it out,
 * Decide it) is started as a part of Do it and opened.
 */
async function startGoal(page, aim, way = "I need to make it happen", guess = "It will take two evenings", plan = "Write it\nShare it") {
  await page.goto(`${BASE}/goals`);
  await tap(page, page.getByRole("button", { name: "Start a goal" }));
  const dialog = page.locator(".v-dialog");
  check(await dialog.getByText("I want to end up with…").count(), "Start a goal does not open on the person's own sentence");
  await dialog.locator("textarea").first().fill(aim);
  check(!(await dialog.getByText("Right now…").count()), "Start a goal still asks what is in the way");
  await tap(page, dialog.getByRole("button", { name: /^(Start|Next)$/ }));
  if (await dialog.getByRole("button", { name: "Start" }).count()) await tap(page, dialog.getByRole("button", { name: "Start" }));
  const step = page.locator(".goals__step");
  await step.waitFor({ state: "visible", timeout: 8000 });
  const words = () => step.locator(".goals__words").first().innerText().then((x) => x.trim());
  check(/^List what .* must be like to count as done enough/.test(await words()), `a goal does not start with what done means: ${await words()}`);
  if (guess === null) return;
  const answer = async (text, was) => {
    await step.locator("textarea:not(.v-textarea__sizer)").first().fill(text);
    await tap(page, step.getByRole("button", { name: "Next" }));
    await page.waitForFunction((o) => (document.querySelector(".goals__step .goals__words")?.textContent?.trim() ?? "") !== o, was, { timeout: 8000 });
  };
  await answer("It is done when it is shared", await words());
  // Revision 97: the questions it raises come next. None raised: the step that works them out runs over nothing and
  // goes on by itself, to the guess.
  check(/^List what about .* is not known yet/.test(await words()), `the questions are not asked after what done means: ${await words()}`);
  await answer("", await words());
  check(/^List, point by point, what working on/.test(await words()), `with no questions raised, the guess does not come next: ${await words()}`);
  await answer(guess, await words());
  // Revision 98: then the plan.
  check(/^List the steps that will get/.test(await words()), `the plan does not follow the guess: ${await words()}`);
  await answer(plan, await words());
  if (!way) return;
  await toDoIt(page);
  await tap(page, step.getByRole("button", { name: "I’m not sure yet" }));
  await tap(page, dialog.getByText(way).first());
  await tap(page, dialog.getByRole("button", { name: "Next", exact: true }));
  await tap(page, dialog.locator(".goals__choice", { hasText: way }).first());
  await tap(page, dialog.getByRole("button", { name: "Start" }));
  await step.waitFor({ state: "visible", timeout: 8000 });
}

/**
 * Walk a goal's steps until `until()` holds: a box is answered with `answerFor(words)`, a decision (Revision 79) by
 * the option `pick(options, words)` names (the first by default), a part is begun. Answers whether `until` held.
 */
// Revision 97: no questions are raised unless a flow says so (`raise`), so their step runs over nothing.
async function walkGoal(page, { until, answerFor = () => "Something about this", pick: chosen = (o) => o[0], max = 90, raise = false, short = false, split = false } = {}) {
  const pick = chosen;
  const step = page.locator(".goals__step");
  for (let i = 0; i < max; i++) {
    if (await until()) return true;
    if (!(await step.count())) return false;
    const words = ((await step.locator(".goals__words").first().textContent().catch(() => "")) || "").trim();
    if (await step.locator(".goals__options").count()) {
      const options = (await step.locator(".goals__option").allInnerTexts()).map((o) => o.trim());
      await tap(page, step.locator(".goals__option", { hasText: pick(options, words) }));
      continue;
    }
    const area = step.locator("textarea:not(.v-textarea__sizer)").first();
    // Revision 98: nothing falls short unless a flow says so (`short`), so the goal is done without an improvement.
    const none = (!raise && /^List what about .* is not known yet/.test(words)) || (!split && /^Pick out which steps of/.test(words)) || (!short && /still falls short of/.test(words));
    if (await area.count()) await area.fill(none ? "" : answerFor(words, i));
    await tap(page, step.getByRole("button", { name: /^(Next|Begin|I’m back|Go through them|Finish)$/ }));
  }
  return await until();
}

/** In the routine editor: a row's ⋯ menu, then one of its items. */
/** In a routine's Edit: open a step by tapping it, say what it gives, and close it with Done. */
async function giveValue(page, words, value) {
  await tap(page, page.getByRole("button", { name: `Change ${words}` }));
  await page.locator(".rt-open").getByRole("textbox", { name: "What it gives (optional)" }).fill(value);
  await tap(page, page.locator(".rt-open").getByRole("button", { name: "Done" }));
}

/** On Import and export (/data), Import a runbook backup and pick one of the golden fixtures (src/runbook/fixtures/golden/). */
async function chooseRunbookBackup(page, name) {
  if (!/\/data$/.test(page.url())) await page.goto(`${BASE}/data`);
  const button = page.getByRole("button", { name: "Import a runbook backup" });
  await button.waitFor({ state: "visible", timeout: 8000 });
  const [chooser] = await Promise.all([page.waitForEvent("filechooser", { timeout: 8000 }), tap(page, button)]);
  await chooser.setFiles(require("node:path").join(__dirname, "..", "src", "runbook", "fixtures", "golden", name));
  await page.locator('[aria-label="Import preview"]').waitFor({ state: "visible", timeout: 8000 });
}

async function waitForServer(url, ms = 30000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`the app did not come up at ${url}`);
}

(async () => {
  let server = null;
  if (!process.env.E2E_URL) {
    server = spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], { stdio: "ignore", detached: true });
    await waitForServer(BASE);
  }
  const browser = await chromium.launch();
  const failures = [];
  let ran = 0;
  try {
    for (const [name, flow] of Object.entries(FLOWS)) {
      if (process.env.E2E_ONLY && !new RegExp(process.env.E2E_ONLY, "i").test(name)) continue;
      ran++;
      let error = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        // A fresh browser context per attempt: empty storage, nothing carried over.
        const context = await browser.newContext(PHONE);
        const page = await context.newPage();
        const consoleErrors = [];
        page.on("pageerror", (e) => consoleErrors.push(e.message));
        if (process.env.E2E_DEBUG) page.on("console", (m) => console.log(`      [console] ${m.text()}`));
        try {
          await flow(page);
          await assertEveryRowCanBeEnded(page);
          check(!consoleErrors.length, `page errors: ${consoleErrors.join(" | ")}`);
          error = null;
        } catch (e) {
          error = e;
          await page.screenshot({ path: `e2e/failure-${name.replace(/[^a-z0-9]+/gi, "-").slice(0, 50)}.png` }).catch(() => {});
        }
        await context.close();
        if (!error) break;
      }
      console.log(`${error ? "FAIL" : "ok  "}  ${name}${error ? `\n      ${error.message.split("\n").slice(0, process.env.E2E_VERBOSE ? 6 : 1).join("\n      ")}` : ""}`);
      if (error) failures.push(name);
    }
  } finally {
    await browser.close();
    if (server) { try { process.kill(-server.pid); } catch { /* already gone */ } }
  }
  console.log(failures.length ? `\n${failures.length} of ${ran} flows failed` : `\nall ${ran} flows passed`);
  process.exit(failures.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
