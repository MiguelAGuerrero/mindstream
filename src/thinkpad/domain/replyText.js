// ---------------------------------------------------------------------------
// A reply from another tool, as text to write into the thread that asked
// (slice 5 of the runbook merge: "replies land as content, not just a summary
// chip"). Pure. ThinkPad's words stay ThinkPad's: this only lays out what came
// back, in plain lines:
//
//   From Focus: <the reply's line>          ("… asks back:" for a question)
//   <the artifact's words, as written>
//   name: https://…                         a link (ThinkPad links the address
//                                           itself when it is http(s); anything
//                                           else stays words)
//   - <each note>
// ---------------------------------------------------------------------------
/** The lines a reply lands as, or "" when it holds nothing to write. `from`: the replying tool's name. */
export function replyAsText(reply, { from = "Another tool" } = {}) {
  if (!reply || reply.outcome === "abandoned" && !reply.text && !reply.artifact) return "";
  const lines = [];
  const line = typeof reply.text === "string" ? reply.text.trim() : "";
  const head = reply.outcome === "question" ? `${from} asks back` : reply.outcome === "abandoned" ? `${from} (not finished)` : `From ${from}`;
  lines.push(line ? `${head}: ${line}` : head);
  const words = reply.artifact?.words?.trim();
  // Words of several paragraphs (what a routine wrote, Revision 65) start a paragraph of their own.
  if (words && words !== line) lines.push(words.includes("\n\n") ? `\n${words}` : words);
  const link = reply.artifact?.link;
  if (link?.where) lines.push(link.name && link.name !== link.where ? `${link.name}: ${link.where}` : link.where);
  for (const n of Array.isArray(reply.notes) ? reply.notes : []) if (typeof n === "string" && n.trim()) lines.push(`- ${n.trim()}`);
  return lines.join("\n");
}
