// ---------------------------------------------------------------------------
// ThinkPadOutline (Revision 81) — an idea's evidence sits indented under it.
//
// The domain (outline.js) says what is under what; this extension draws it:
// each evidence paragraph gets a depth class, and in Reflect an idea with
// evidence gets a fold control at its start ("▸ 3" folded, "▾" open), and the
// evidence of a folded idea is hidden. The text is untouched: folding is only a
// class on the paragraph, so offsets, marks and export do not change.
// ---------------------------------------------------------------------------

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export const thinkPadOutlineKey = new PluginKey("thinkPadOutline");

/**
 * Which paragraphs are hidden: those under a folded idea.
 * entries: [{ id, depth, size }] in text order; open: Set of idea ids shown open.
 */
export function hiddenIds(entries, { fold, open }) {
  const hidden = new Set();
  if (!fold) return hidden;
  (entries ?? []).forEach((e, i) => {
    if (e.size > 0 && !open?.has(e.id)) {
      for (const under of entries.slice(i + 1, i + 1 + e.size)) hidden.add(under.id);
    }
  });
  return hidden;
}

function foldButton(entry, isOpen, onToggle) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `thinkpad-fold${isOpen ? " thinkpad-fold--open" : ""}`;
  btn.setAttribute("contenteditable", "false");
  btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  btn.setAttribute("aria-label", isOpen ? "Fold the evidence" : `Show the evidence (${entry.size})`);
  btn.textContent = isOpen ? "▾" : `▸ ${entry.size}`;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    onToggle?.(entry.id);
  });
  return btn;
}

function build(doc, { entries, fold, open, onToggle }) {
  if (!entries?.length) return DecorationSet.empty;
  const byId = new Map(entries.map((e) => [e.id, e]));
  if (![...byId.values()].some((e) => e.depth > 0)) return DecorationSet.empty;
  const hidden = hiddenIds(entries, { fold, open });
  const decos = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== "paragraph") return true;
    const entry = byId.get(node.attrs?.id);
    if (!entry) return false;
    const classes = [];
    if (entry.depth > 0) classes.push("thinkpad-evidence", `thinkpad-evidence--d${Math.min(entry.depth, 4)}`);
    if (hidden.has(entry.id)) classes.push("thinkpad-evidence--folded");
    if (entry.size > 0) classes.push("thinkpad-idea");
    if (classes.length) decos.push(Decoration.node(pos, pos + node.nodeSize, { class: classes.join(" ") }));
    if (fold && entry.size > 0) {
      const isOpen = !!open?.has(entry.id);
      decos.push(Decoration.widget(pos + 1, () => foldButton(entry, isOpen, onToggle), {
        side: -1, key: `fold-${entry.id}-${isOpen ? "o" : "c"}-${entry.size}`, stopEvent: () => true,
      }));
    }
    return false;
  });
  return DecorationSet.create(doc, decos);
}

export const ThinkPadOutline = Extension.create({
  name: "thinkPadOutline",

  addOptions() {
    return {
      /** (ideaId) => void — fold or unfold an idea. */
      onToggle: null,
    };
  },

  addCommands() {
    return {
      setOutline:
        (outline) =>
        ({ tr, dispatch }) => {
          if (dispatch) dispatch(tr.setMeta(thinkPadOutlineKey, outline));
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const onToggle = this.options.onToggle;
    const empty = { entries: [], fold: false, open: new Set() };
    return [
      new Plugin({
        key: thinkPadOutlineKey,
        state: {
          init: () => ({ outline: empty, decos: DecorationSet.empty }),
          apply: (tr, value, _old, newState) => {
            const meta = tr.getMeta(thinkPadOutlineKey);
            const outline = meta ?? value.outline;
            if (meta || tr.docChanged) return { outline, decos: build(newState.doc, { ...outline, onToggle }) };
            return value;
          },
        },
        props: {
          decorations(state) {
            return thinkPadOutlineKey.getState(state)?.decos ?? DecorationSet.empty;
          },
        },
      }),
    ];
  },
});
