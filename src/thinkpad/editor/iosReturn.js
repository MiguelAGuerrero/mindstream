// Return on an iPhone: let the keyboard's own line break through, so text that
// arrives with it is kept.
//
// ProseMirror (prosemirror-view, still in 1.44) works around iOS by noting a
// Return key press and, if a new paragraph appears in the page within ~225ms,
// throwing that DOM change away and replaying a plain Enter. When a keyboard
// delivers a Return and more text together (Wispr Flow pasting a dictated
// transcript of several paragraphs), the text after the first line break is in
// the thrown-away change, so only the first paragraph stays.
//
// Taking the Return keydown here, without preventDefault, keeps ProseMirror from
// noting it: the browser inserts the line break, and ProseMirror reads the change
// like any other edit. A bare Return still ends up as ProseMirror's own Enter: a
// change that only adds an empty paragraph is recognised as one.
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

/** The same test prosemirror-view uses for iOS (iPhone, iPad, iPadOS). */
export function isIOS(nav = typeof navigator === "undefined" ? null : navigator) {
  if (!nav) return false;
  const safari = /Apple Computer/.test(nav.vendor ?? "");
  return safari && (/Mobile\/\w+/.test(nav.userAgent ?? "") || (nav.maxTouchPoints ?? 0) > 2);
}

/** A plain Return press (not Shift/Ctrl/Alt/Cmd+Return, not an IME composing). */
export function isPlainReturn(event) {
  return event.keyCode === 13 && !event.isComposing
    && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey;
}

export const IosReturn = Extension.create({
  name: "iosReturn",
  addOptions() {
    return { ios: isIOS };
  },
  addProseMirrorPlugins() {
    const ios = this.options.ios();
    return [
      new Plugin({
        key: new PluginKey("iosReturn"),
        props: {
          handleDOMEvents: {
            keydown: (_view, event) => ios && isPlainReturn(event),
          },
        },
      }),
    ];
  },
});
