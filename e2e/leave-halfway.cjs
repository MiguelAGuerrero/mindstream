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
  // Below the fold: scroll to it first, as a person would.
  const { height } = page.viewportSize();
  if (box.y < 0 || box.y + box.height > height) {
    await locator.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    box = await locator.first().boundingBox();
  }
  const x = at === "start" ? box.x + Math.min(40, box.width / 2) : box.x + box.width / 2;
  const y = at === "start" ? box.y + Math.min(10, box.height / 2) : box.y + box.height / 2;
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(450);
}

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

const FLOWS = {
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

  "a thread can be set aside from inside it": async (page) => {
    await padWithThread(page);
    await tap(page, page.getByRole("button", { name: "Set aside" }));
    check((await page.locator(".drill-bar").count()) === 0, "still inside the thread after Set aside");
    await goHome(page);
    check((await pickUp(page)).length === 0, "the thread is still listed on Home");
  },

  '"Focus on this" then "Not now" leaves nothing waiting': async (page) => {
    await padWithThread(page);
    await tap(page, page.getByRole("button", { name: "Focus on this" }));
    await tap(page, page.getByRole("button", { name: "Not now" }));
    await goHome(page);
    const rows = await pickUp(page);
    check(!rows.some((r) => /Waiting on/.test(r)), `a request is still waiting: ${JSON.stringify(rows)}`);
  },

  '"Focus on this" then walking away can be stopped from Home': async (page) => {
    await padWithThread(page);
    await tap(page, page.getByRole("button", { name: "Focus on this" }));
    await page.getByRole("button", { name: "Start focus" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Waiting on Focus/.test(r)), "expected a Waiting on Focus row");
    await tap(page, page.getByRole("button", { name: "Stop waiting" }));
    check(!(await pickUp(page)).some((r) => /Waiting on/.test(r)), "still waiting after Stop waiting");
  },

  "a started focus request opens its context, and ending it clears the wait": async (page) => {
    await padWithThread(page);
    await tap(page, page.getByRole("button", { name: "Focus on this" }));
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

  "a focus that asked ThinkPad for steps stops waiting when its context is ended": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Plan the move");
    await field.press("Enter");
    await tap(page, page.getByRole("button", { name: "Decompose" }));
    await tap(page, page.locator(".composer-sources .v-btn").nth(1)); // think it through elsewhere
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
    // Paused with a note, it is on the queue with it.
    await tap(page, page.getByRole("button", { name: "Pause" }));
    await page.locator(".v-dialog textarea").first().fill("the shop opens");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Pause" }));
    await goHome(page);
    check((await pickUp(page)).some((r) => /Paused: the shop opens/.test(r)), `expected the paused run, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Pack for the trip" }));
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

  // Runbook merge, slice 2: the importer on the hidden /runbook page.
  "a runbook backup previewed and walked away from is cancelled, and nothing is written": async (page) => {
    await chooseRunbookBackup(page, "p115-backup.json");
    check(/This backup has/.test(await page.locator('[data-test="runbook-holds"]').innerText()), "no import preview");
    await goHome(page);
    check(!(await pickUp(page)).length, `Home lists something: ${JSON.stringify(await pickUp(page))}`);
    await page.goto(`${BASE}/runbook`);
    await page.locator('[data-test="runbook-stored"]').waitFor({ state: "visible", timeout: 8000 });
    check(!(await page.locator('[aria-label="Import preview"]').count()), "the preview is still there after walking away");
    // Home brought in the starter routines (the one-time workflows import, slice 4); the preview wrote nothing.
    check(/Stored: 5 routines, 0 runs\./.test(await page.locator('[data-test="runbook-stored"]').innerText()), "something was written");
    // Cancel from the preview itself.
    await chooseRunbookBackup(page, "p115-backup.json");
    await tap(page, page.getByRole("button", { name: "Cancel" }));
    check(!(await page.locator('[aria-label="Import preview"]').count()), "Cancel left the preview");
  },

  "a runbook backup brought in is kept after a reload, Undo takes it back, and another tab sees it": async (page) => {
    const other = await page.context().newPage();
    await other.goto(`${BASE}/runbook`);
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
    await tap(page, page.getByRole("button", { name: "Start Research and synthesize" }));
    await page.locator(".srun-focus", { hasText: "Define the research question" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    const rows = await pickUp(page);
    check(!rows.some((r) => /Waiting on/.test(r)), `something is waiting: ${JSON.stringify(rows)}`);
    check(rows.some((r) => /Running: Define the research question/.test(r)), `expected the run on Home, saw ${JSON.stringify(rows)}`);
    await tap(page, page.locator(".home-loops__row", { hasText: "Research and synthesize" }));
    await endRun(page);
    await goHome(page);
    check(!(await pickUp(page)).length, `rows remain: ${JSON.stringify(await pickUp(page))}`);
  },

  "an edit that adds a For each, walked away from, is listed on Home and cancelled there": async (page) => {
    await newRoutine(page, "Edit the photos", ["List the photos"]);
    await rowMenu(page, "List the photos", "Gives a value");
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Keep" }));
    await tap(page, page.getByRole("button", { name: "For each" }));
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: "Add" }));
    await page.locator(".rt-row", { hasText: "For each photo in {photos}" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Editing: 3 unsaved changes/.test(r)), `expected the draft on Home, saw ${JSON.stringify(await pickUp(page))}`);
    await page.reload();
    await page.waitForTimeout(800);
    check((await pickUp(page)).some((r) => /Editing: 3 unsaved changes/.test(r)), "the draft did not survive a reload");
    // It opens where it is edited, with its Cancel there too.
    await tap(page, page.locator(".home-loops__row", { hasText: "Edit the photos" }));
    await page.locator(".rt-row", { hasText: "For each photo in {photos}" }).waitFor({ state: "visible", timeout: 8000 });
    check(await page.getByRole("button", { name: "Cancel" }).count(), "no Cancel where the draft opens");
    await goHome(page);
    await tap(page, page.getByRole("button", { name: "Cancel edit" }));
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft is still listed after Cancel edit");
    await page.reload();
    await page.waitForTimeout(800);
    check(!(await pickUp(page)).some((r) => /Editing/.test(r)), "the draft came back after a reload");
  },

  "a run taken into an In any order block and walked away from is picked up from Home and ended": async (page) => {
    await newRoutine(page, "Send the prints", ["Print them"]);
    await tap(page, page.getByRole("button", { name: "In any order" }));
    await page.locator(".v-dialog textarea").first().fill("Email Ann\nEmail Bo");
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

  "a focus that asked the library for a routine and was walked away from stops waiting from Home": async (page) => {
    await page.goto(`${BASE}/focus`);
    const field = page.locator("textarea, input").first();
    await field.waitFor({ state: "visible", timeout: 8000 });
    await field.fill("Plan the move");
    await field.press("Enter");
    await tap(page, page.getByRole("button", { name: "Decompose" }));
    await tap(page, page.locator(".composer-sources .v-btn", { hasText: "A routine" }));
    await page.getByRole("button", { name: "Use this routine" }).waitFor({ state: "visible", timeout: 8000 });
    await goHome(page);
    check((await pickUp(page)).some((r) => /Waiting on Routines/.test(r)), `expected a Waiting on Routines row, saw ${JSON.stringify(await pickUp(page))}`);
    await tap(page, page.getByRole("button", { name: "Stop waiting" }));
    check(!(await pickUp(page)).some((r) => /Waiting on/.test(r)), "still waiting after Stop waiting");
    // Asked again and answered: the routine runs at the step that asked.
    await tap(page, page.locator(".home-loops__row", { hasText: "Plan the move" }));
    await tap(page, page.getByRole("button", { name: "Decompose" }));
    await tap(page, page.locator(".composer-sources .v-btn", { hasText: "A routine" }));
    await tap(page, page.locator(".v-radio", { hasText: "Make a decision" }));
    await tap(page, page.getByRole("button", { name: "Use this routine" }));
    await tap(page, page.locator(".v-dialog").getByRole("button", { name: /^Start/ }));
    await page.locator(".srun-focus", { hasText: "State the decision to be made." }).waitFor({ state: "visible", timeout: 8000 });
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
};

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
  for (const s of steps) {
    const add = page.getByLabel("Add a step");
    await add.fill(s);
    await add.press("Enter");
    await page.waitForTimeout(250);
  }
}

/** In the routine editor: a row's ⋯ menu, then one of its items. */
async function rowMenu(page, words, item) {
  await tap(page, page.getByRole("button", { name: `Change ${words}` }));
  await tap(page, page.locator(".v-overlay--active .v-list-item", { hasText: item }));
}

/** On /runbook, Import a runbook backup and pick one of the golden fixtures (src/runbook/fixtures/golden/). */
async function chooseRunbookBackup(page, name) {
  if (!/\/runbook$/.test(page.url())) await page.goto(`${BASE}/runbook`);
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
      console.log(`${error ? "FAIL" : "ok  "}  ${name}${error ? `\n      ${error.message.split("\n")[0]}` : ""}`);
      if (error) failures.push(name);
    }
  } finally {
    await browser.close();
    if (server) { try { process.kill(-server.pid); } catch { /* already gone */ } }
  }
  console.log(failures.length ? `\n${failures.length} of ${ran} flows failed` : `\nall ${ran} flows passed`);
  process.exit(failures.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
