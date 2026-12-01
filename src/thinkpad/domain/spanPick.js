// ---------------------------------------------------------------------------
// Span picking — choosing a few words inside one paragraph by tap (Revision 56).
//
// A paragraph stays one block; a move can anchor to part of it. On a phone
// there is no reliable drag, so the pick is built by taps:
//   first tap in a paragraph  → the sentence under the finger
//   tap a word inside the pick → narrow to that word (it becomes the anchor)
//   tap another word           → stretch from the anchor to it
//   tap again                  → a new anchor, and so on
// Word / Phrase / Sentence / ¶ snap the pick to that unit, and each edge can
// move by one word. Pure: offsets in, offsets out. Offsets are absolute
// character positions; `block` is the paragraph's { start, end, text }.
// ---------------------------------------------------------------------------

const SENTENCE_END = /[.?!…]["”’)\]]*$/;
const PHRASE_END = /[.?!…,;:—]["”’)\]]*$/;

/** The words of a block as absolute { start, end, text } ranges. */
export function wordsOf(block) {
  const out = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(block.text))) out.push({ start: block.start + m.index, end: block.start + m.index + m[0].length, text: m[0] });
  return out;
}

/** Index of the word at (or nearest before) an absolute position; -1 if none. */
export function wordIndexAt(words, pos) {
  if (!words.length) return -1;
  let best = 0;
  for (let i = 0; i < words.length; i++) if (pos >= words[i].start) best = i;
  return best;
}

function unitIndexes(words, i, unit) {
  if (unit === "word") return [i, i];
  if (unit === "block") return [0, words.length - 1];
  const re = unit === "sentence" ? SENTENCE_END : PHRASE_END;
  let a = i;
  while (a > 0 && !re.test(words[a - 1].text)) a--;
  let b = i;
  while (b < words.length - 1 && !re.test(words[b].text)) b++;
  return [a, b];
}

function make(block, words, a, b, anchor, unit) {
  const start = words[a].start;
  const end = words[b].end;
  return { block, start, end, text: block.text.slice(start - block.start, end - block.start), anchor, unit };
}

function indexesOf(words, pick) {
  const a = words.findIndex((w) => w.end > pick.start);
  let b = -1;
  for (let i = words.length - 1; i >= 0; i--) if (words[i].start < pick.end) { b = i; break; }
  return [Math.max(0, a), Math.max(0, b)];
}

/**
 * A tap at `pos` inside `block`, given the current pick (or null). Returns the
 * next pick: { block, start, end, text, anchor, unit } or null for an empty block.
 */
export function tapPick(pick, block, pos) {
  const words = wordsOf(block);
  if (!words.length) return null;
  const i = wordIndexAt(words, pos);
  const same = pick && pick.block && pick.block.start === block.start && pick.block.end === block.end;
  if (!same) {
    const [a, b] = unitIndexes(words, i, "sentence");
    return make(block, words, a, b, null, "sentence");
  }
  const [a, b] = indexesOf(words, pick);
  if (pick.anchor === null || pick.anchor === undefined) {
    // A tap outside a sentence pick moves to the sentence there.
    if (pick.unit !== "range" && (i < a || i > b)) {
      const [sa, sb] = unitIndexes(words, i, "sentence");
      return make(block, words, sa, sb, null, "sentence");
    }
    return make(block, words, i, i, i, "word");
  }
  const lo = Math.min(pick.anchor, i);
  const hi = Math.max(pick.anchor, i);
  return make(block, words, lo, hi, null, "range");
}

/** Snap the pick to the unit ("word" | "phrase" | "sentence" | "block") around it. */
export function snapPick(pick, unit) {
  if (!pick) return pick;
  const words = wordsOf(pick.block);
  if (!words.length) return pick;
  // Snap around one word: the anchor if there is one, else the pick's first
  // word, so a smaller unit shrinks the pick and a larger one grows it.
  const [a] = indexesOf(words, pick);
  const i = Number.isInteger(pick.anchor) ? pick.anchor : a;
  if (unit === "word") return make(pick.block, words, i, i, i, "word");
  const [lo, hi] = unitIndexes(words, i, unit);
  return make(pick.block, words, lo, hi, null, unit);
}

/** Move one edge ("start" | "end") by one word (dir -1 or +1). Same pick when it cannot move. */
export function nudgePick(pick, edge, dir) {
  if (!pick) return pick;
  const words = wordsOf(pick.block);
  let [a, b] = indexesOf(words, pick);
  if (edge === "start") a = Math.min(Math.max(0, a + dir), b);
  else b = Math.max(Math.min(words.length - 1, b + dir), a);
  const next = make(pick.block, words, a, b, null, "range");
  return next.start === pick.start && next.end === pick.end ? pick : next;
}

/** Whether the pick is the whole block. */
export function isWholeBlock(pick) {
  if (!pick?.block) return false;
  const words = wordsOf(pick.block);
  return !!words.length && pick.start <= words[0].start && pick.end >= words[words.length - 1].end;
}
