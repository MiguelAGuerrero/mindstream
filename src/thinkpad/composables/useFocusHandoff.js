import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { useHandoffStore } from "../../handoff/handoffStore.js";
import { ASKED_QUERY_PARAM, WANTS, getTool, toolsFor } from "../../handoff/toolRegistry.js";
import { padForThread } from "../domain/padDomain";
import { moveToRequest } from "../domain/moveHandoff.js";
import { replyAsText } from "../domain/replyText.js";
import { usePadStore } from "../store/padStore";

/**
 * ThinkPad as a sender: "Focus on this" asks for the current move to be stepped
 * through (`want: "step-through"`) and opens whatever serves that verb with only
 * the request id. ThinkPad stays the source of truth; it never reads another
 * tool's state.
 *
 * Slice 5: what comes back lands as content. A reply (with `at`, written since
 * slice 5) is written once into the thread that asked: its line, its artifact's
 * words and link, its notes. `focusSummary` is the chip beside it: how many
 * times it was worked on, and the minutes only when time was recorded. And
 * `?asked=<id>` (one tap back from the item that answers a request ThinkPad
 * sent) opens the thread that asked.
 *
 * @param {{ surface: object, currentContext: import('vue').Ref<object|null> }} deps
 *   surface: the useThinkPadSurface() result; currentContext: the current pad ref.
 */
export function useFocusHandoff({ surface, currentContext }) {
  const route = useRoute();
  const router = useRouter();
  const store = useHandoffStore();
  store.hydrate();
  const padStore = usePadStore();
  const { pads, isLoaded } = storeToRefs(padStore);

  const thread = computed(() => (surface.isAtRoot ? null : (surface.viewFrame ?? null)));

  const body = computed(() => {
    const t = thread.value;
    if (!t) return null;
    const anchor = t.parentAnchor;
    const parentDoc = anchor?.annotationId ? padForThread(currentContext.value, anchor.parentFrameId ?? null) : null;
    const annotation = (parentDoc?.annotations ?? []).find((a) => a.id === anchor?.annotationId) ?? null;
    return moveToRequest({ thread: t, annotation });
  });

  const target = computed(() => toolsFor(WANTS.STEP_THROUGH)[0] ?? null);
  const canFocus = computed(() => !!body.value && !!target.value && store.ready);

  function focusOnThisMove() {
    if (!canFocus.value) return;
    const handoff = store.create({
      replyTo: { tool: "thinkpad", ref: thread.value.id },
      to: { tool: target.value.id },
      want: WANTS.STEP_THROUGH,
      ...body.value,
    });
    if (!handoff) return;
    router.push(store.routeFor(handoff));
  }

  // Revision 65: ask for this to be written, step by step (`want: "write"`); what was written lands in the thread.
  const writer = computed(() => toolsFor(WANTS.WRITE)[0] ?? null);
  const canWrite = computed(() => !!body.value && !!writer.value && store.ready);
  function writeThis() {
    if (!canWrite.value) return;
    const handoff = store.create({
      replyTo: { tool: "thinkpad", ref: thread.value.id },
      to: { tool: writer.value.id },
      want: WANTS.WRITE,
      ...body.value,
    });
    if (!handoff) return;
    router.push(store.routeFor(handoff));
  }

  /** e.g. { label: "2 sessions · 50 min", reflection } for this move, or null. No "0 min": minutes only when kept. */
  const focusSummary = computed(() => {
    const t = thread.value;
    const s = t ? store.summaryFor("thinkpad", t.id, WANTS.STEP_THROUGH) : null;
    if (!s) return null;
    const times = `${s.sessions} ${s.sessions === 1 ? "session" : "sessions"}`;
    return {
      label: s.timed ? `${times} · ${s.minutes} min` : times,
      reflection: s.lastText,
    };
  });

  // Writing that landed this visit, offered once to be pulled together when its pad is the one open (Pull together works
  // on what is in view). Dismissed or taken, it is not offered again; nothing of this is stored.
  const landedAll = ref([]);
  const landed = computed({
    get: () => landedAll.value.find((l) => padForThread(currentContext.value, l.threadId)) ?? null,
    set: (v) => {
      if (v === null && landed.value) landedAll.value = landedAll.value.filter((l) => l !== landed.value);
    },
  });
  function pullTogether() {
    const l = landed.value;
    landed.value = null;
    if (l) padStore.pullTogether({ threadId: l.threadId });
  }

  // Replies land as content: each reply to a step-through ThinkPad sent, written into the thread that asked, once.
  // Replies from before slice 5 (no `at`) keep only the chip, so nothing old is written into a thread now.
  watch(
    [isLoaded, () => store.ready, () => store.handoffs],
    ([loaded, ready]) => {
      if (!loaded || !ready) return;
      for (const h of store.answeredFrom("thinkpad")) {
        if ((h.want !== WANTS.STEP_THROUGH && h.want !== WANTS.WRITE) || !h.reply?.at) continue;
        const text = replyAsText(h.reply, { from: getTool(h.to.tool)?.name });
        if (!text || !padStore.landReply({ threadId: h.replyTo.ref, handoffId: h.id, text })) continue;
        // Revision 65: what a routine wrote is offered to be pulled together (Synthesize), once, as it lands.
        const sections = h.want === WANTS.WRITE ? (h.reply.artifact?.words ?? "").split("\n").filter((l) => /^# /.test(l)).length : 0;
        if (sections) landedAll.value = [...landedAll.value.filter((l) => l.threadId !== h.replyTo.ref), { threadId: h.replyTo.ref, sections }];
      }
    },
    { immediate: true },
  );

  // One tap back from the item that answers a request ThinkPad sent: open the thread that asked.
  watch(
    [() => route.query[ASKED_QUERY_PARAM], isLoaded, () => store.ready],
    ([asked, loaded, ready]) => {
      if (typeof asked !== "string" || !asked || !loaded || !ready) return;
      const h = store.get(asked, "thinkpad");
      const threadId = h?.replyTo?.tool === "thinkpad" ? h.replyTo.ref : null;
      const pad = threadId ? pads.value.find((p) => padForThread(p, threadId)) : null;
      const { [ASKED_QUERY_PARAM]: _drop, ...rest } = route.query;
      router.replace({ name: "thinkpad", query: pad ? { ...rest, pad: pad.id, thread: threadId } : rest });
    },
    { immediate: true },
  );

  return { canFocus, focusOnThisMove, canWrite, writeThis, writeTo: writer, landed, pullTogether, focusSummary };
}
