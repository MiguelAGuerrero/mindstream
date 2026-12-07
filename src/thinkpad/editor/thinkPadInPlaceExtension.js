// ---------------------------------------------------------------------------
// ThinkPadInPlace (Revision 82) — select paragraphs and write a synthesis in
// the document itself, not in a sheet.
//
// Selecting: every top-level paragraph gets a check circle at its start; the
// evidence under an idea is selected with it and has no circle of its own. The
// page decides what a tap does (the panel routes it); this only draws.
//
// A synthesis not yet in the text shows where it will land: its picks are
// hidden and one block stands at the first of them, in one of three states:
// being written here (a box to write the idea in), started and left (a row
// that opens the box again), or inserted and waiting for the next draft (the
// idea, its picks folded under it). The text is untouched throughout.
//
// A connection (queue 20261206-connect-as-insertion) hides nothing: its block
// stands after its first pick. Once in the text, every pick of a connection
// carries a ↔ mark in the margin, and the connection's paragraph a "↔ N" that
// shows the picks as they read when linked (`links`).
// ---------------------------------------------------------------------------

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export const thinkPadInPlaceKey = new PluginKey("thinkPadInPlace");

const EMPTY = Object.freeze({ select: null, pending: [], composing: null, open: new Set(), inserts: [], links: [] });

/**
 * Which paragraph ids each kind of mark goes on, from the page's state.
 * select: { units: [{ id, under, busy }], picked: [ids] } or null
 * pending: [{ threadId, coveredIds }]
 */
export function inPlaceMarks({ select, pending }) {
  const circles = new Map(); // id → "on" | "off" | "busy"
  const under = new Map(); // evidence id → its idea is picked
  if (select) {
    const picked = new Set(select.picked ?? []);
    for (const u of select.units ?? []) {
      circles.set(u.id, u.busy ? "busy" : picked.has(u.id) ? "on" : "off");
      for (const e of u.under ?? []) under.set(e, picked.has(u.id));
    }
  }
  const hidden = new Set((pending ?? []).flatMap((s) => s.coveredIds ?? []));
  return { circles, under, hidden };
}

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    node.setAttribute(k, v === true ? "" : String(v));
  }
  if (text !== null) node.textContent = text;
  return node;
}

function evidenceList(picks) {
  const list = el("ol", { class: "thinkpad-synth__evidence" });
  for (const p of picks) {
    const li = el("li", { class: "thinkpad-synth__pick" }, p.text);
    if (p.under?.length) li.appendChild(el("span", { class: "thinkpad-synth__under" }, ` +${p.under.length} under it`));
    list.appendChild(li);
  }
  return list;
}

function action(label, kind, threadId, onAction, extra = "") {
  const b = el("button", { type: "button", class: `thinkpad-synth__action ${extra}`.trim() }, label);
  b.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); onAction?.(kind, threadId); });
  return b;
}

/** The words a block uses: a synthesis writes the broader idea; a connection, what ties its picks. */
const WORDS = {
  synth: { write: "The broader idea", placeholder: "What do these paragraphs say together?", list: "Evidence", name: "Synthesis", empty: "No idea written yet. Tap to write it." },
  connect: { write: "The connection", placeholder: "What ties these paragraphs together?", list: "Connects", name: "Connection", empty: "Nothing written yet. Tap to write it." },
};
const wordsFor = (s) => WORDS[s.connect ? "connect" : "synth"];

function composer(s, { onDraft, onAction }) {
  const w = wordsFor(s);
  const box = el("section", { class: "thinkpad-synth thinkpad-synth--compose", contenteditable: "false", "aria-label": `Write ${w.write.toLowerCase()}` });
  box.appendChild(el("div", { class: "thinkpad-synth__label" }, w.write));
  const ta = el("textarea", {
    class: "thinkpad-synth__input", rows: "3", "aria-label": w.write,
    placeholder: w.placeholder,
  });
  ta.value = s.draft ?? "";
  const grow = () => { ta.style.height = "auto"; ta.style.height = `${ta.scrollHeight}px`; };
  ta.addEventListener("input", () => { grow(); onDraft?.(s.threadId, ta.value); });
  box.appendChild(ta);
  box.appendChild(el("div", { class: "thinkpad-synth__count" }, `${w.list} · ${s.picks.length}`));
  box.appendChild(evidenceList(s.picks));
  const foot = el("div", { class: "thinkpad-synth__foot" });
  foot.appendChild(action("Set aside", "aside", s.threadId, onAction));
  foot.appendChild(action("Open as a thread", "thread", s.threadId, onAction));
  box.appendChild(foot);
  requestAnimationFrame(() => { grow(); if (!ta.value) ta.focus({ preventScroll: true }); });
  return box;
}

function inProgress(s, { onAction }) {
  const w = wordsFor(s);
  const btn = el("button", {
    type: "button", class: "thinkpad-synth thinkpad-synth--open", contenteditable: "false",
    "aria-label": `${w.name} in progress over ${s.picks.length} paragraphs. Continue writing it`,
  });
  const head = el("span", { class: "thinkpad-synth__label" }, `${w.name} in progress · ${s.picks.length} paragraphs`);
  btn.appendChild(head);
  const draft = (s.draft ?? "").trim();
  btn.appendChild(el("span", { class: "thinkpad-synth__draft" }, draft || w.empty));
  btn.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); onAction?.("compose", s.threadId); });
  return btn;
}

function staged(s, isOpen, { onAction, onToggle }) {
  const w = wordsFor(s);
  const box = el("section", { class: "thinkpad-synth thinkpad-synth--staged", contenteditable: "false", "aria-label": `${w.name} waiting for the next draft` });
  const p = el("p", { class: "thinkpad-synth__idea" });
  const what = s.connect ? "what it connects" : "the evidence";
  const fold = el("button", {
    type: "button", class: `thinkpad-fold${isOpen ? " thinkpad-fold--open" : ""}`,
    "aria-expanded": isOpen ? "true" : "false",
    "aria-label": isOpen ? `Fold ${what}` : `Show ${what} (${s.picks.length})`,
  }, isOpen ? "▾" : `${s.connect ? "↔" : "▸"} ${s.picks.length}`);
  fold.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); onToggle?.(`synth:${s.threadId}`); });
  p.appendChild(fold);
  p.appendChild(document.createTextNode(s.idea));
  box.appendChild(p);
  if (isOpen) box.appendChild(evidenceList(s.picks));
  const foot = el("div", { class: "thinkpad-synth__foot" });
  foot.appendChild(el("span", { class: "thinkpad-synth__note" }, "In the next draft"));
  foot.appendChild(action("Edit", "unstage", s.threadId, onAction));
  box.appendChild(foot);
  return box;
}

// A routine run at a point and not yet resolved (Miguel, 2026-12-06) shows where its result will land: a row after
// the paragraph it was called beside (at the top when it was called before any). Tapping it opens its thread.
function insertRow(r, { onAction }) {
  const btn = el("button", {
    type: "button", class: `thinkpad-insert-row${r.aside ? " thinkpad-insert-row--aside" : ""}`, contenteditable: "false",
    "aria-label": `${r.label}: a routine ${r.aside ? "set aside" : "in progress"} here. Open it`,
  });
  btn.appendChild(el("span", { class: "thinkpad-insert-row__icon", "aria-hidden": "true" }, "▸"));
  btn.appendChild(el("span", { class: "thinkpad-insert-row__name" }, r.label));
  btn.appendChild(el("span", { class: "thinkpad-insert-row__state" }, r.aside ? "set aside" : "in progress"));
  btn.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); onAction?.("open-insert", r.threadId); });
  return btn;
}

// A connection in the text: "↔ N" at the start of its paragraph; open, the picks as they read when linked (`linkList`,
// a block of its own after the paragraph).
function linkMark(c, isOpen, { onToggle }) {
  const wrap = el("span", { class: "thinkpad-link", contenteditable: "false" });
  const btn = el("button", {
    type: "button", class: `thinkpad-link__count${isOpen ? " thinkpad-link__count--open" : ""}`,
    "aria-expanded": isOpen ? "true" : "false",
    "aria-label": isOpen ? "Hide what this connects" : `Connects ${c.picks.length} paragraphs. Show them`,
  }, `↔ ${c.picks.length}`);
  btn.addEventListener("mousedown", (ev) => ev.preventDefault());
  btn.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); onToggle?.(`link:${c.ideaId}`); });
  wrap.appendChild(btn);
  return wrap;
}

function linkList(c) {
  const box = el("div", { class: "thinkpad-link__picks", contenteditable: "false", "aria-label": "What it connects, as they read when linked" });
  box.appendChild(evidenceList(c.picks));
  return box;
}

function build(doc, state, handlers) {
  const { select, pending, composing, open, inserts } = state;
  const links = state.links ?? [];
  if (!select && !pending?.length && !inserts?.length && !links.length) return DecorationSet.empty;
  const linkOf = new Map(links.map((c) => [c.ideaId, c]));
  const linked = new Set(links.flatMap((c) => c.picks.map((p) => p.ideaId)).filter(Boolean));
  const afterPos = new Map(); // a connection's first pick → where its block stands
  const { circles, under, hidden } = inPlaceMarks(state);
  const firstPos = new Map(); // threadId → pos of its first covered paragraph
  const owner = new Map();
  for (const s of pending ?? []) for (const id of s.coveredIds ?? []) if (!owner.has(id)) owner.set(id, s);
  const decos = [];
  const insertsAfter = new Map(); // paragraph id → routines run after it
  for (const r of inserts ?? []) insertsAfter.set(r.ideaId ?? "", [...(insertsAfter.get(r.ideaId ?? "") ?? []), r]);
  for (const r of insertsAfter.get("") ?? []) {
    decos.push(Decoration.widget(0, () => insertRow(r, handlers), { side: -1, key: `insert-${r.threadId}-${r.aside ? "a" : "o"}`, stopEvent: () => true, ignoreSelection: true }));
  }
  doc.descendants((node, pos) => {
    if (node.type.name !== "paragraph") return true;
    const id = node.attrs?.id;
    if (!id) return false;
    for (const r of insertsAfter.get(id) ?? []) {
      decos.push(Decoration.widget(pos + node.nodeSize, () => insertRow(r, handlers), { side: 1, key: `insert-${r.threadId}-${r.aside ? "a" : "o"}`, stopEvent: () => true, ignoreSelection: true }));
    }
    const classes = [];
    if (linked.has(id)) classes.push("thinkpad-linked");
    const conn = linkOf.get(id);
    if (conn) {
      const isOpen = !!open?.has(`link:${id}`);
      decos.push(Decoration.widget(pos + 1, () => linkMark(conn, isOpen, handlers), { side: -1, key: `link-${id}-${conn.picks.length}-${isOpen ? "o" : "c"}`, stopEvent: () => true, ignoreSelection: true }));
      if (isOpen) decos.push(Decoration.widget(pos + node.nodeSize, () => linkList(conn), { side: -1, key: `link-list-${id}`, stopEvent: () => true, ignoreSelection: true }));
    }
    afterPos.set(id, pos + node.nodeSize);
    if (hidden.has(id)) {
      classes.push("thinkpad-synth-hidden");
      const s = owner.get(id);
      if (s && !firstPos.has(s.threadId)) firstPos.set(s.threadId, pos);
    } else if (circles.has(id)) {
      const c = circles.get(id);
      classes.push("thinkpad-sel", `thinkpad-sel--${c}`);
      decos.push(Decoration.widget(pos + 1, () => {
        const mark = el("span", { class: `thinkpad-sel__circle thinkpad-sel__circle--${c}`, contenteditable: "false", "aria-hidden": "true" });
        return mark;
      }, { side: -1, key: `sel-${id}-${c}`, ignoreSelection: true }));
    } else if (under.has(id)) {
      classes.push("thinkpad-sel-under", under.get(id) ? "thinkpad-sel-under--on" : "");
    }
    const cls = classes.filter(Boolean).join(" ");
    if (cls) decos.push(Decoration.node(pos, pos + node.nodeSize, { class: cls }));
    return false;
  });
  for (const s of pending ?? []) {
    const at = s.connect ? afterPos.get(s.after) : firstPos.get(s.threadId);
    if (at === undefined) continue;
    let make; let key;
    if (s.staged) {
      const isOpen = !!open?.has(`synth:${s.threadId}`);
      make = () => staged(s, isOpen, handlers);
      key = `synth-staged-${s.threadId}-${isOpen ? "o" : "c"}-${s.idea}`;
    } else if (composing === s.threadId) {
      make = () => composer(s, handlers);
      key = `synth-compose-${s.threadId}`;
    } else {
      make = () => inProgress(s, handlers);
      key = `synth-open-${s.threadId}-${s.draft}`;
    }
    decos.push(Decoration.widget(at, make, { side: s.connect ? 1 : -1, key, stopEvent: () => true, ignoreSelection: true }));
  }
  return DecorationSet.create(doc, decos);
}

export const ThinkPadInPlace = Extension.create({
  name: "thinkPadInPlace",

  addOptions() {
    return {
      /** (threadId, text) => void — the words of the idea being written. */
      onDraft: null,
      /** (kind, threadId) => void — compose | aside | thread | unstage | open-insert. */
      onAction: null,
      /** (key) => void — fold or open a waiting synthesis. */
      onToggle: null,
    };
  },

  addCommands() {
    return {
      setInPlace:
        (state) =>
        ({ tr, dispatch }) => {
          if (dispatch) dispatch(tr.setMeta(thinkPadInPlaceKey, state));
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const handlers = { onDraft: this.options.onDraft, onAction: this.options.onAction, onToggle: this.options.onToggle };
    return [
      new Plugin({
        key: thinkPadInPlaceKey,
        state: {
          init: () => ({ state: EMPTY, decos: DecorationSet.empty }),
          apply: (tr, value, _old, newState) => {
            const meta = tr.getMeta(thinkPadInPlaceKey);
            const state = meta ?? value.state;
            if (meta || tr.docChanged) return { state, decos: build(newState.doc, state, handlers) };
            return value;
          },
        },
        props: {
          decorations(state) {
            return thinkPadInPlaceKey.getState(state)?.decos ?? DecorationSet.empty;
          },
        },
      }),
    ];
  },
});
