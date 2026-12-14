import { computed, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { useHandoffStore } from "../../handoff/handoffStore.js";
import { HANDOFF_QUERY_PARAM } from "../../handoff/toolRegistry.js";
import { usePadStore } from "../store/padStore";
import { stepsOfLines } from "../../handoff/steps.js";
import { formTextFromSteps } from "../domain/formFromSteps.js";

/**
 * ThinkPad as a receiver of "think this through" (roadmap §4.2, `want: "think"`).
 * Another tool sends a request with only its id in the URL. This opens a pad
 * titled with the request's `text`, binds the request to that pad so it can be
 * found again, and, while that pad is on screen, offers a way to reply. Since
 * slice 5 the reply is what came of the thinking: words (prose, the artifact's
 * words; its first line is the reply's line), a link, and steps when there are
 * some; or a sharper question back ("question"); or dropped ("abandoned").
 * Every way out goes back to the item that asked (`routeBack`). The requests
 * are read from the runbook's database: nothing is done before they are
 * (`store.ready`). No minutes are sent: the time since a request was taken is
 * not time spent on it (time is kept only as a run's sittings, when on). Imports only the shared channel, never another tool.
 */
export function useDecomposeHandoff() {
  const route = useRoute();
  const router = useRouter();
  const store = useHandoffStore();
  store.hydrate();
  const padStore = usePadStore();
  const { currentPadId, isLoaded, pads } = storeToRefs(padStore);

  const queryId = computed(() => {
    const raw = route.query[HANDOFF_QUERY_PARAM];
    const id = Array.isArray(raw) ? raw[0] : raw;
    return typeof id === "string" && id ? id : null;
  });

  function stripQuery() {
    const { [HANDOFF_QUERY_PARAM]: _drop, ...rest } = route.query;
    return router.replace({ name: "thinkpad", query: rest });
  }

  // Arrival. Wait for pads to load so the new pad is not merged away. A fresh
  // request opens a new pad. One already accepted and still unanswered (the
  // "open" link back from the sender) reopens the pad it was bound to.
  watch(
    [queryId, isLoaded, () => store.ready],
    ([id, loaded, ready]) => {
      if (!id || !loaded || !ready) return;
      const fresh = store.peek(id, "thinkpad");
      if (fresh) {
        const pad = padStore.newPad({ outcome: fresh.text });
        if (!fresh.oneWay && fresh.steps?.length) {
          // A workflow run: written out as a document, a heading per step. The
          // sender waits on nothing, so the request is answered on arrival.
          padStore.setPadText({ text: formTextFromSteps(fresh.steps) });
          store.answer(id, "thinkpad", { outcome: "resolved", notes: ["Written out as a document in a new pad."] });
        } else {
          // A one-way Send, or a request to think it through: the pad is the
          // work, and the request is bound to it so it can be found and settled.
          store.accept(id, "thinkpad", pad.id);
        }
      } else {
        const known = store.get(id, "thinkpad");
        if (known?.to.ref && !known.reply) padStore.activatePad(known.to.ref);
      }
      stripQuery();
    },
    { immediate: true },
  );

  // A request is answered even when its pad is gone: deleting the pad that
  // was opened for it ends the request as abandoned, so the asker stops waiting.
  watch(
    [isLoaded, () => pads.value.map((p) => p.id).join("|"), () => store.ready],
    ([loaded, , ready]) => {
      if (!loaded || !ready) return;
      const ids = new Set(pads.value.map((p) => p.id));
      store.settleAccepted("thinkpad", (h) => !!h.to.ref && ids.has(h.to.ref));
    },
    { immediate: true },
  );

  // The mirror case: a request ThinkPad sent from a thread stops when that
  // thread (or its pad) is gone, so nothing keeps waiting on its behalf.
  function threadIds(list) {
    const ids = new Set();
    const visit = (t) => { ids.add(t.id); (t.subThreads ?? []).forEach(visit); };
    for (const pad of list) (pad.threads ?? []).forEach(visit);
    return ids;
  }
  watch(
    [isLoaded, pads, () => store.ready],
    ([loaded, , ready]) => {
      if (!loaded || !ready) return;
      if (!store.waitingFrom("thinkpad").length) return;
      const alive = threadIds(pads.value);
      store.cancelOrphans("thinkpad", (h) => alive.has(h.replyTo.ref));
    },
    { immediate: true },
  );

  /** The unanswered request attached to the pad on screen, or null. */
  const open = computed(() => (currentPadId.value ? store.openFor("thinkpad", currentPadId.value) : null));

  function goBack(handoff) {
    router.push(store.routeBack(handoff));
  }

  /**
   * Reply with what came of the thinking and go back to the item that asked. `words`: prose (kept whole as the
   * artifact's words; its first line is the reply's line); `link`: `{ name, where }`; `steps`: lines, one step each, the
   * lines indented under one its own steps (Revision 125);
   * `question`: send the words back as a sharper question instead of an answer. False when there is nothing to send.
   */
  function replyWith({ words = "", link = null, steps = "", question = false } = {}) {
    const handoff = open.value;
    const prose = typeof words === "string" ? words.trim() : "";
    const list = question ? [] : stepsOfLines(steps);
    const where = typeof link?.where === "string" ? link.where.trim() : "";
    if (!handoff || (question ? !prose : !prose && !where && !list.length)) return false;
    const first = prose.split(/\r?\n/).find((l) => l.trim()) ?? "";
    const sent = store.reply(handoff.id, {
      outcome: question ? "question" : "resolved",
      ...(first && { text: first }),
      ...(list.length && { steps: list }),
      ...((prose || where) && { artifact: { ...(prose && { words: prose }), ...(where && { link: { name: link.name ?? "", where } }) } }),
    });
    if (sent) goBack(handoff);
    return sent;
  }

  /** Reply with the steps only (one per line) and go back. False when there is nothing to send. */
  function returnSteps(draft) {
    return replyWith({ steps: draft });
  }

  /** Give up without an answer (an `abandoned` reply) and return to the tool that asked. */
  function drop() {
    const handoff = open.value;
    if (!handoff) return false;
    store.reply(handoff.id, { outcome: "abandoned" });
    goBack(handoff);
    return true;
  }

  /** Back to the item that asked, leaving the request open (it waits there; nothing is answered). */
  function backToAsker() {
    const handoff = open.value;
    if (handoff) goBack(handoff);
  }

  return { open, replyWith, returnSteps, drop, backToAsker };
}
