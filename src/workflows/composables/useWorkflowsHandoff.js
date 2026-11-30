import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useHandoffStore } from "../../handoff/handoffStore.js";
import { HANDOFF_QUERY_PARAM, WANTS, getTool, routeForTool, toolsFor } from "../../handoff/toolRegistry.js";
import { readRoutine } from "../../engine/run";
import { routineSteps, routineTag } from "../../runbook/routineMeta";

/**
 * The routine library's side of the channel (roadmap §4.2, §4.3), on the runbook's routines since slice 4. It supplies
 * steps:
 *   choose-steps  a tool asks for steps; you choose a routine here and its steps go back in the reply as content, with
 *                 its tag (which routine, which version). Focus, a view on the same runbook, runs the routine itself at
 *                 the step that asked; ThinkPad writes the steps into its thread.
 *   keep          a tool hands over steps to keep; a routine is made of them and opened here. Only this page writes the
 *                 library from a request.
 * And it can write a routine out as a document ("think"). It never names the tool that serves a verb. Running a routine
 * needs no request any more: the library and Focus share the runbook, so Start starts the run and opens it in Focus.
 *
 * @param rb the runbook store (useRunbook), already reading its data.
 */
export function useWorkflowsHandoff(rb) {
  const route = useRoute();
  const router = useRouter();
  const store = useHandoffStore();
  store.hydrate();

  const queryId = computed(() => {
    const raw = route.query[HANDOFF_QUERY_PARAM];
    const id = Array.isArray(raw) ? raw[0] : raw;
    return typeof id === "string" && id ? id : null;
  });

  // Peeking never consumes, so a reload keeps you in pick mode.
  const pending = computed(() => (queryId.value ? store.peek(queryId.value, "workflows") : null));

  /** A request for steps waiting on your choice, or null. */
  const pickRequest = computed(() => (pending.value?.want === WANTS.CHOOSE_STEPS ? pending.value : null));
  const requesterName = computed(() => getTool(pickRequest.value?.replyTo?.tool)?.name ?? "");

  function back(request) {
    router.push(routeForTool(request.replyTo.tool));
  }

  // Keep: once the runbook is read, the handed-over steps become a routine (answered with it), opened in the editor. A
  // request it cannot keep (no steps) is answered "abandoned", never left waiting.
  watch(
    [pending, () => rb.ready],
    ([h, ready]) => {
      if (!h || !ready || h.want !== WANTS.KEEP) return;
      const kept = rb.keepSteps({ words: h.text, steps: h.steps ?? [] });
      if (!kept.ok) {
        store.decline(h.id, "workflows");
        router.replace({ name: "workflows" });
        return;
      }
      store.answer(h.id, "workflows", { outcome: "resolved", text: rb.data.routines[kept.routineId]?.words ?? h.text, tag: routineTag(rb.data, kept.routineId) });
      router.replace({ name: "workflows", query: { id: kept.routineId } });
    },
    { immediate: true },
  );

  // A routine written out as a document is answered by ThinkPad when it arrives; if the routine is removed first, the
  // request is cancelled, so nothing waits on behalf of a routine that is gone.
  watch(
    () => rb.ready && rb.data,
    (data) => {
      if (!data) return;
      store.cancelOrphans("workflows", (h) => {
        const r = readRoutine(data, h.replyTo?.ref ?? "");
        return !!r && !r.removedAt;
      });
    },
    { immediate: true },
  );

  /** Answer the pending request with this routine's steps and go back. */
  function choose(routineId) {
    const request = pickRequest.value;
    const steps = routineSteps(rb.data, routineId);
    if (!request || !steps.length) return false;
    const words = rb.data.routines[routineId]?.words ?? "";
    const taken = store.answer(request.id, "workflows", { outcome: "resolved", text: words, steps, tag: routineTag(rb.data, routineId) });
    if (!taken) return false;
    back(taken);
    return true;
  }

  /** Decline the pending request (an `abandoned` reply) and go back. */
  function cancelPick() {
    const request = pickRequest.value;
    if (!request) return;
    store.decline(request.id, "workflows");
    back(request);
  }

  const thinkerFor = (steps) => (steps.length ? toolsFor(WANTS.THINK, steps)[0] ?? null : null);

  /** Write this routine out as a document to work through in your own order (steps that all produce words). */
  function writeOut(routineId) {
    const steps = routineSteps(rb.data, routineId);
    const target = thinkerFor(steps);
    if (!target) return false;
    const handoff = store.create({
      replyTo: { tool: "workflows", ref: routineId },
      to: { tool: target.id },
      want: WANTS.THINK,
      text: rb.data.routines[routineId]?.words ?? "",
      steps,
      tag: routineTag(rb.data, routineId),
    });
    if (!handoff) return false;
    router.push(store.routeFor(handoff));
    return true;
  }

  return {
    writeOut,
    canWriteOut: (routineId) => !!thinkerFor(routineSteps(rb.data, routineId)),
    pickRequest,
    requesterName,
    choose,
    cancelPick,
  };
}
