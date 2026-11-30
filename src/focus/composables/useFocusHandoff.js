import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useHandoffStore } from "../../handoff/handoffStore.js";
import { HANDOFF_QUERY_PARAM, WANTS, getTool, toolsFor } from "../../handoff/toolRegistry.js";
import { focusToRequest, stepsFromReply } from "../model/decomposeHandoff.js";
import { requestOutcome, runForRequest } from "../model/requests.js";
import { routineOfTag } from "../../runbook/routineMeta";

/**
 * Focus's side of the channel (roadmap §4.2), on the runbook's runs since slice 3.
 *
 * Receiving ("step-through"): reads `/focus?handoff=<id>`, exposes the pending request for the "ready to start" screen,
 * and on Start makes a run for it (a one-off focus, or a routine of the steps it came with) and accepts the request
 * naming that run. The request is answered when the run ends: Done (or Next off its last step) answers "resolved" with
 * what the run gave; End answers "abandoned". A request whose run is gone is answered "abandoned" too.
 *
 * Sending: asks for steps for the step a run is on by verb ("think", "choose-steps"), and hands a level's steps over to
 * be kept ("keep"). The run waits on one request at a time (`focus.awaiting` on the run). Focus never names the tool
 * that serves a verb; the registry finds it.
 */
export function useFocusHandoff() {
  const route = useRoute();
  const router = useRouter();
  const store = useHandoffStore();
  store.hydrate();

  const handoffId = computed(() => {
    const raw = route.query[HANDOFF_QUERY_PARAM];
    const id = Array.isArray(raw) ? raw[0] : raw;
    return typeof id === "string" && id ? id : null;
  });

  /** The request waiting for the user to begin, or null. Peeking never consumes. */
  const pending = computed(() => (handoffId.value ? store.peek(handoffId.value, "focus") : null));

  function stripQuery() {
    const { [HANDOFF_QUERY_PARAM]: _drop, ...rest } = route.query;
    return router.replace({ name: "focus", query: rest });
  }

  /**
   * Accept the pending request. `makeWork(seed)` makes the run for it and returns its id, which the request is bound to;
   * a request is never taken without work standing behind it. Returns the seed (with `runId`), or null.
   */
  function accept(makeWork) {
    const h = pending.value;
    if (!h) {
      stripQuery();
      return null;
    }
    const seed = { request: h, origin: h.replyTo, handoffId: h.id };
    const ref = makeWork(seed);
    const taken = ref != null && store.accept(h.id, "focus", String(ref));
    stripQuery();
    return taken ? { ...seed, runId: ref } : null;
  }

  /** "Not now": turn it down, so reload/back cannot bring it back and the asker stops waiting. */
  function dismiss() {
    const id = handoffId.value;
    if (id) store.decline(id, "focus");
    stripQuery();
  }

  /** Answer the request a run answers, now (End: "abandoned"; the run's own ending is answered by `reconcile`). */
  function reportEnd(data, runId, outcome) {
    const id = data.runs[runId]?.focus?.handoffId;
    if (!id) return;
    store.reply(id, outcome === "abandoned" ? { outcome } : requestOutcome(data, runId));
  }

  /**
   * Keep requests and runs in step (on load and after every change to the runbook's data):
   * - a request accepted here whose run has ended is answered with the run's outcome; one whose run is gone, abandoned;
   * - a request a run asked for steps is cancelled when the run has ended, is gone, or stopped waiting on it;
   * - a run whose request came back empty or turned down stops waiting (returned in `dropped`);
   * - a link back to a request already accepted here opens its run (returned as `runId`).
   * @param {object} data the runbook's data; `contexts`: the import's map from old context ids to runs.
   */
  function reconcile(data, contexts = {}) {
    for (const h of store.acceptedBy("focus")) {
      const runId = runForRequest(data, h, contexts);
      const run = runId ? data.runs[runId] : undefined;
      if (run?.endedAt) store.reply(h.id, requestOutcome(data, runId));
    }
    store.settleAccepted("focus", (h) => !!runForRequest(data, h, contexts));
    const awaited = new Map();
    for (const run of Object.values(data.runs)) {
      const id = run?.focus?.awaiting;
      if (typeof id === "string" && !run.endedAt) awaited.set(id, run.id);
    }
    store.cancelOrphans("focus", (h) => awaited.has(h.id));
    const dropped = [...awaited].filter(([id]) => awaitingState(id)?.status === "dropped").map(([, runId]) => runId);
    const id = handoffId.value;
    if (!id || store.peek(id, "focus")) return { dropped, runId: null };
    stripQuery();
    const h = store.get(id, "focus");
    return { dropped, runId: h && h.to.tool === "focus" ? runForRequest(data, h, contexts) : null };
  }

  // --- Sending --------------------------------------------------------------

  const thinker = computed(() => toolsFor(WANTS.THINK)[0] ?? null);
  const chooser = computed(() => toolsFor(WANTS.CHOOSE_STEPS)[0] ?? null);
  const keeper = computed(() => toolsFor(WANTS.KEEP)[0] ?? null);
  /** Something can think a focus through and send steps back. */
  const canDecomposeElsewhere = computed(() => thinker.value != null);
  /** Something can supply saved steps. */
  const canPickSteps = computed(() => chooser.value != null);
  /** Something can keep a plan's steps. */
  const canSaveSteps = computed(() => keeper.value != null);

  /** What asked: the run and the step, as the request's opaque `replyTo.ref`. */
  const askerRef = (runId, itemId) => `${runId}/${itemId}`;

  // Ask for steps for the step a run is on. Returns `{ id, route }` to remember and go to, or null.
  function askForSteps(target, want, { focus, breadcrumb, runId, itemId } = {}) {
    const body = focusToRequest({ focus, breadcrumb });
    if (!target || !body || !runId || !itemId) return null;
    const handoff = store.create({ replyTo: { tool: "focus", ref: askerRef(runId, itemId) }, to: { tool: target.id }, want, ...body });
    return handoff ? { id: handoff.id, route: store.routeFor(handoff) } : null;
  }

  /** Ask for the step to be thought through, with steps sent back. */
  const sendDecompose = (args) => askForSteps(thinker.value, WANTS.THINK, args);
  /** Ask for saved steps for the step. */
  const sendPickSteps = (args) => askForSteps(chooser.value, WANTS.CHOOSE_STEPS, args);

  /** Hand a level's steps over to be kept as a workflow. Returns the route to go to, or null. */
  function sendSaveSteps({ title, steps, runId } = {}) {
    const target = keeper.value;
    if (!target || !runId) return null;
    const handoff = store.create({ replyTo: { tool: "focus", ref: String(runId) }, to: { tool: target.id }, want: WANTS.KEEP, text: title, steps });
    return handoff ? store.routeFor(handoff) : null;
  }

  /**
   * Where a request a run sent stands:
   *   null                         nothing awaited
   *   { status: "waiting" }        no reply yet
   *   { status: "ready", steps }   the reply carries steps to work through
   *   { status: "dropped" }        it came back empty or abandoned
   * plus `sourceName` (the receiving tool, for wording), `item` (the step that asked, when the request says), and
   * `routine` when the steps are a routine of the runbook's (the library answers with its tag, slice 4: Focus and the
   * library are views on the one runbook store, so the routine itself is run rather than a copy of its steps).
   */
  function awaitingState(id) {
    if (!id) return null;
    const h = store.get(id, "focus");
    const sourceName = getTool(h?.to.tool)?.name ?? "";
    const ref = h?.replyTo?.ref ?? "";
    const item = ref.includes("/") ? ref.slice(ref.indexOf("/") + 1) : null;
    const reply = store.replyFor(id, "focus");
    if (!h) return { status: "dropped", steps: [], sourceName, item };
    if (!reply) return { status: "waiting", steps: [], sourceName, item };
    const steps = reply.outcome === "abandoned" ? [] : stepsFromReply(reply);
    const routine = h.want === WANTS.CHOOSE_STEPS ? routineOfTag(reply.tag) : null;
    return steps.length ? { status: "ready", steps, sourceName, item, routine } : { status: "dropped", steps: [], sourceName, item };
  }

  /** Route back to the receiver of a request still being worked on. */
  function routeForAwaiting(id) {
    const h = id ? store.get(id, "focus") : null;
    return h ? store.routeFor(h) : null;
  }

  /** Stop waiting: the receiver can no longer accept it, and it ends as abandoned. */
  function cancelAwaiting(id) {
    if (id) store.cancel(id, "focus");
  }

  return {
    pending,
    accept,
    dismiss,
    reconcile,
    reportEnd,
    canDecomposeElsewhere,
    canPickSteps,
    canSaveSteps,
    sendDecompose,
    sendPickSteps,
    sendSaveSteps,
    awaitingState,
    routeForAwaiting,
    cancelAwaiting,
  };
}
