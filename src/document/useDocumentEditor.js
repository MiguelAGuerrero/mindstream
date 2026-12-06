// ---------------------------------------------------------------------------
// The document surface's editor (roadmap Revision 96): one level of text as
// paragraphs with stable ids, plain text in and out, history, a placeholder,
// and paste as plain text. It knows nothing of any tool. A tool adds what is
// its own (ThinkPad's marks, block actions, outline) as `extensions`, and its
// own handlers through the editor's options, which are passed on as given.
// ---------------------------------------------------------------------------
import { useEditor } from "@tiptap/vue-3";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import HardBreak from "@tiptap/extension-hard-break";
import History from "@tiptap/extension-history";
import Placeholder from "@tiptap/extension-placeholder";
import UniqueID from "@tiptap/extension-unique-id";
import { textToInlineJSON } from "./doc";

/** The surface's own schema and behaviour: paragraphs with ids, soft breaks, history, a placeholder. */
export function surfaceExtensions({ placeholder = () => "Write…" } = {}) {
  return [
    Document,
    Paragraph,
    Text,
    HardBreak,
    History,
    UniqueID.configure({ types: ["paragraph"] }),
    Placeholder.configure({ placeholder }),
  ];
}

/**
 * Pasted text goes in as plain text: blank lines split paragraphs, a single newline is a soft break. Without it the
 * default parser splits blank lines into nodes the schema rejects, silently dropping text.
 */
export function plainTextPaste(getEditor) {
  return (_view, event) => {
    const text = event.clipboardData?.getData("text/plain");
    if (text == null || text === "") return false;
    event.preventDefault();
    const content = text.split(/\n\n+/).map((p) => {
      const inline = textToInlineJSON(p);
      return inline.length ? { type: "paragraph", content: inline } : { type: "paragraph" };
    });
    if (content.length) getEditor()?.commands.insertContent(content);
    return true;
  };
}

/**
 * A TipTap editor on the surface. `placeholder` is a function (read when shown); `extensions` are the tool's own,
 * after the surface's; `editorProps` are merged over the surface's (a tool may replace the paste handler). Every
 * other option (content, editable, onUpdate, onSelectionUpdate, onFocus, onBlur…) is passed on unchanged.
 */
export function useDocumentEditor({ placeholder, extensions = [], editorProps = {}, ...options } = {}) {
  let editor = null;
  editor = useEditor({
    ...options,
    extensions: [...surfaceExtensions({ placeholder }), ...extensions],
    editorProps: { handlePaste: plainTextPaste(() => editor?.value), ...editorProps },
  });
  return editor;
}
