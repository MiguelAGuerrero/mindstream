// ---------------------------------------------------------------------------
// Handoff store — the shell's one channel between tools (roadmap §4.2, §4.3).
// A sender `create`s a request and navigates to the receiver's route with only
// its id. The receiver `peek`s it (to show a ready screen), then `accept`s it
// (naming the work it made), `answer`s it at once, or `decline`s it, and
// `reply`s when accepted work ends. The sender reads its own reply with
// `replyFor`, or `summaryFor` across several. Tools never read each other's state.
//
// Since slice 5 of the runbook merge the requests are kept in the runbook's
// IndexedDB database (`mindstream_runbook`, store `handoffs`), next to the
// routines and runs, held by the runbook store as part of its `wire` and saved
// in the same transaction as its data. They were in localStorage before; the
// runbook store brought them in once (wire.js). Records are replaced, never
// mutated (copy-on-write).
//
// Reading is no longer synchronous on the first visit: until the database has
// been read (`ready`), every read answers nothing (null, [], false) and every
// write is refused (null / false), as the runbook store refuses with `loading`.
// Everything that reads is reactive, so a screen fills in once it is read.
// Receivers wait for `ready` before they act on a request.
// ---------------------------------------------------------------------------
import { acceptHMRUpdate, defineStore } from "pinia";
import { computed } from "vue";
import { HANDOFF_QUERY_PARAM, ASKED_QUERY_PARAM, getTool, routeForTool, serves } from "./toolRegistry.js";
import { createRequest, newHandoffId, normalizeReply, summarizeReplies } from "./handoffModel.js";
import { addShelfItem } from "../shelf/shelf.js";
import { useRunbookStore } from "../runbook/store/runbookStore.js";
import { handoffList, shelfList, withRecords } from "../runbook/wire.js";

let seq = 0;
let shelfSeq = 0;

function copy(handoff) {
  return JSON.parse(JSON.stringify(handoff));
}

const own = (records, id) => (records && typeof id === "string" && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

export const useHandoffStore = defineStore("handoff", () => {
  const rb = useRunbookStore();

  /** Whether the requests have been read from the database. */
  const ready = computed(() => rb.ready);
  /** The requests, oldest first. */
  const handoffs = computed(() => (rb.ready ? handoffList(rb.wire) : []));
  /** Kept for readers of the old shape: read once the database has been read. */
  const hydrated = ready;

  /** Requests still waiting on a reply (Phase 4 open loops), newest first. */
  const waiting = computed(() => handoffs.value.filter((h) => h.replyTo && !h.reply).reverse());
  /** The waiting requests as workspace rows (Phase 4), each with its ending. */
  const openLoops = computed(() =>
    waiting.value.map((h) => ({
      tool: h.to.tool,
      id: h.id,
      title: h.text,
      next: `Waiting on ${getTool(h.to.tool)?.name ?? "another tool"}`,
      where: getTool(h.replyTo.tool)?.name ?? "",
      place: { handoff: h.id },
      end: { label: "Stop waiting", action: "stopWaiting", args: { id: h.id } },
    })));

  const find = (id) => own(rb.wire.handoffs, id);
  /** Saves one changed request (and, optionally, the shelf changed with it). False until the database is read. */
  function _put(record, wire = rb.wire) {
    return rb.putWire({ wire: withRecords(wire, "handoffs", { [record.id]: record }) }).ok === true;
  }

  /** Stop waiting on a request, on behalf of whichever tool sent it. */
  function stopWaiting({ id } = {}) {
    const h = find(id);
    return h?.replyTo ? cancel(id, h.replyTo.tool) : false;
  }

  /** Reads the requests (the runbook's database, with the one-time move from localStorage). Resolves to whether they are there. */
  function hydrate() {
    return rb.hydrate();
  }

  /** Mint and store a request. Returns a copy, or null when it can't be delivered (or before the database is read). */
  function create(message = {}) {
    if (!rb.ready) return null;
    const now = new Date().toISOString();
    const request = createRequest(message, { id: newHandoffId(now, seq++), now });
    if (!request) return null;
    return _put(request) ? copy(request) : null;
  }

  function _deliverable(id, toTool) {
    if (!rb.ready || typeof id !== "string" || !id) return null;
    const h = find(id);
    if (!h || h.consumedAt) return null;
    if (h.to.tool !== toTool || !serves(toTool, h.want, h.steps ?? [])) return null;
    return h;
  }

  /** Read a pending request without consuming it. Null if missing, consumed, not for `toTool`, or not read yet. */
  function peek(id, toTool) {
    const h = _deliverable(id, toTool);
    return h ? copy(h) : null;
  }

  // Taking a request is only possible together with saying what becomes of
  // it. There is deliberately no bare "take": that is how a request ends up
  // taken and never answered (Revision 40). A receiver has three choices:
  //   accept(id, tool, ref)   work on it; `ref` names the work made for it
  //   answer(id, tool, reply) take it and answer in one step
  //   decline(id, tool)       turn it down

  /**
   * Take a pending request to work on. `ref` names the receiver's own work
   * for it (a pad id, a run id) and is required when a reply is expected,
   * so the request can be answered as abandoned if that work goes away
   * (settleAccepted). Null if missing, already taken, not for `toTool`, or
   * no ref was given. A second call returns null.
   */
  function accept(id, toTool, ref) {
    const clean = typeof ref === "string" ? ref.trim() : "";
    const pending = _deliverable(id, toTool);
    if (!pending || (!pending.oneWay && !clean)) return null;
    const taken = { ...pending, consumedAt: new Date().toISOString(), ...(clean && { to: { ...pending.to, ref: clean } }) };
    return _put(taken) ? copy(taken) : null;
  }

  /** Take a pending request and answer it in one step. Returns the request, or null. */
  function answer(id, toTool, message) {
    const pending = _deliverable(id, toTool);
    if (!pending) return null;
    const now = new Date().toISOString();
    let taken = { ...pending, consumedAt: now };
    if (!pending.oneWay) {
      const clean = normalizeReply({ ...message, at: now }, pending);
      if (!clean) return null;
      taken = { ...taken, reply: clean };
    }
    return _put(taken) ? copy(taken) : null;
  }

  /**
   * The receiver turns a pending request down ("Not now"): it is taken so it
   * cannot come back, and answered as abandoned so the sender stops waiting.
   * A request is never left silently unanswered (tool contract, point 4).
   */
  function decline(id, toTool) {
    const h = _deliverable(id, toTool);
    if (!h) return false;
    const now = new Date().toISOString();
    const taken = { ...h, consumedAt: now };
    let wire = rb.wire;
    if (h.oneWay) {
      // A one-way Send has no asker to tell: its text goes to the shelf
      // (roadmap §4.3) instead of being lost, in the same write. A set of steps
      // is not text in transit (it still lives where it came from), so it is
      // just dropped.
      if (!h.steps?.length) {
        const items = addShelfItem(shelfList(wire), { text: h.text, from: null }, { id: `shelf:${Date.now().toString(36)}:${shelfSeq++}`, now });
        if (items[0]) wire = withRecords(wire, "shelf", { [items[0].id]: items[0] });
      }
    } else if (!h.reply) {
      taken.reply = normalizeReply({ outcome: "abandoned", at: now }, h);
    }
    return _put(taken, wire);
  }

  /**
   * The requests `toTool` accepted and has not answered yet. A receiver uses
   * this to notice work of its own that is gone (a deleted pad, an ended run)
   * and answer those requests as abandoned.
   */
  function acceptedBy(toTool) {
    return handoffs.value.filter((h) => h.to.tool === toTool && h.consumedAt && h.replyTo && !h.reply).map(copy);
  }

  /** The requests `tool` sent that have no reply yet. A sender uses this to stop waiting for work whose asker is gone. */
  function waitingFrom(tool) {
    return handoffs.value.filter((h) => h.replyTo?.tool === tool && !h.reply).map(copy);
  }

  /** The requests `tool` sent that have been answered, oldest first (a sender lands what came back). */
  function answeredFrom(tool) {
    return handoffs.value.filter((h) => h.replyTo?.tool === tool && h.reply).map(copy);
  }

  /**
   * Answer as abandoned every request `toTool` accepted whose work is gone.
   * `isAlive(request)` says whether the receiver still has the work.
   */
  function settleAccepted(toTool, isAlive) {
    let settled = 0;
    for (const h of acceptedBy(toTool)) {
      if (!isAlive(h) && reply(h.id, { outcome: "abandoned" })) settled++;
    }
    return settled;
  }

  /**
   * Cancel every unanswered request `tool` sent whose asker is gone.
   * `isAlive(request)` says whether what asked (its replyTo.ref) still exists.
   */
  function cancelOrphans(tool, isAlive) {
    let cancelled = 0;
    for (const h of waitingFrom(tool)) {
      if (!isAlive(h) && cancel(h.id, tool)) cancelled++;
    }
    return cancelled;
  }

  /** Send the reply. Written once; ignored for unknown ids, repeats, or an unknown outcome. */
  function reply(id, message) {
    if (!rb.ready || typeof id !== "string" || !id) return false;
    const h = find(id);
    if (!h || h.reply) return false;
    const clean = normalizeReply({ ...message, at: new Date().toISOString() }, h);
    if (!clean) return false;
    return _put({ ...h, reply: clean });
  }

  /** One request by id, readable only by the tool that sent it or the tool it went to. */
  function get(id, tool) {
    const h = rb.ready ? find(id) : undefined;
    return h && (h.replyTo?.tool === tool || h.to.tool === tool) ? copy(h) : null;
  }

  /** The reply to one request, readable only by the tool that sent it. Null until it arrives. */
  function replyFor(id, senderTool) {
    const h = rb.ready ? find(id) : undefined;
    if (!h || h.replyTo?.tool !== senderTool || !h.reply) return null;
    return copy(h.reply);
  }

  /** The request `toTool` accepted into `ref` that has no reply yet, or null. */
  function openFor(toTool, ref) {
    const h = handoffs.value.find((x) => x.to.tool === toTool && x.to.ref === ref && x.consumedAt && !x.reply);
    return h ? copy(h) : null;
  }

  /** The sender stops waiting: nothing can accept it later, and it ends as abandoned. */
  function cancel(id, senderTool) {
    if (!rb.ready) return false;
    const h = find(id);
    if (!h || h.replyTo?.tool !== senderTool) return false;
    if (h.consumedAt && h.reply) return true;
    const now = new Date().toISOString();
    return _put({ ...h, consumedAt: h.consumedAt ?? now, reply: h.reply ?? normalizeReply({ outcome: "abandoned", at: now }, h) });
  }

  /** Aggregate replies for everything `tool` sent about `ref`; null when none. */
  function summaryFor(tool, ref, want = null) {
    return summarizeReplies(handoffs.value.filter((h) =>
      h.replyTo?.tool === tool && h.replyTo.ref === ref && (want == null || h.want === want)));
  }

  /** Route location for opening a request's receiver (with the request, so it opens the item that answers it). */
  function routeFor(handoff) {
    if (!handoff?.to?.tool || !handoff.id) return null;
    return routeForTool(handoff.to.tool, { [HANDOFF_QUERY_PARAM]: handoff.id });
  }

  /** Route location back to what asked: the asker's tool, told which of its requests (it opens the item that asked). */
  function routeBack(handoff) {
    if (!handoff?.replyTo?.tool || !handoff.id) return null;
    return routeForTool(handoff.replyTo.tool, { [ASKED_QUERY_PARAM]: handoff.id });
  }

  return {
    ready,
    hydrated,
    handoffs,
    waiting,
    openLoops,
    _put,
    _deliverable,
    stopWaiting,
    hydrate,
    create,
    peek,
    accept,
    answer,
    decline,
    acceptedBy,
    waitingFrom,
    answeredFrom,
    settleAccepted,
    cancelOrphans,
    reply,
    get,
    replyFor,
    openFor,
    cancel,
    summaryFor,
    routeFor,
    routeBack,
  };
});

// Keeps HMR from leaving a stale store instance (a newly added getter would read undefined until a reload).
if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useHandoffStore, import.meta.hot));
}
