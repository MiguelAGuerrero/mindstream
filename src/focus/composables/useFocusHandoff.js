import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useHandoffStore } from "../../handoff/handoffStore.js";
import { useRunbookStore } from "../../runbook/store/runbookStore.js";
import { ASKED_QUERY_PARAM, HANDOFF_QUERY_PARAM, WANTS, getTool, toolsFor } from "../../handoff/toolRegistry.js";
import { cleanSteps } from "../../handoff/steps.js";
import { focusToRequest } from "../model/decomposeHandoff.js";
import { requestOutcome, runForRequest } from "../model/requests.js";
import { routineOfTag } from "../../runbook/routineMeta";
import { asksOf } from "../../runbook/asks";

/**
 * Focus's side of the channel (roadmap §4.2), on the runbook's runs since slice 3.
 *
 * Receiving ("step-through"): reads `/focus?handoff=<id>`, exposes the pending request for the "ready to start" screen,
 * and on Start makes a run for it (a one-off focus, or a routine of the steps it came with) and accepts the request
 * naming that run. The request is answered when the run ends: Done (or Next off its last step) answers "resolved" with
 * what the run gave; End answers "abandoned". A request whose run is gone is answered "abandoned" too.
 *
 * Asking (slice 5): a run's step asks another tool by verb ("think", "choose-steps", "keep"), and the run waits on that
 * request (`focus.asks`, several at once, on one step or several). The request and the wait are written together
 * (`askFrom`, one Undo). When the reply comes back it is taken into the step (`takeReply`): its words and artifact are
 * what the step was given; steps that came with it are offered to take up. Every ending answers: a run that ends, or is
 * gone, cancels what it waits on. Focus never names the tool that serves a verb; the registry finds it.
 *
 * Context switching: a waiting step opens the item that answers it (`routeForAsk`: the receiver, with the request); that
 * item comes back here with `?asked=<id>`, which opens the run that asked.
 */
export function useFocusHandoff() {
  const route = useRoute();
  const router = useRouter();
  const store = useHandoffStore();
  const rb = useRunbookStore();
  store.hydrate();

  const queryId = (param) => {
    const raw = route.query[param];
    const id = Array.isArray(raw) ? raw[0] : raw;
    return typeof id === "string" && id ? id : null;
  };
  const handoffId = computed(() => queryId(HANDOFF_QUERY_PARAM));

  /** The request waiting for the user to begin, or null. Peeking never consumes. */
  const pending = computed(() => (handoffId.value ? store.peek(handoffId.value, "focus") : null));

  function stripQuery(...params) {
    const rest = { ...route.query };
    for (const p of params.length ? params : [HANDOFF_QUERY_PARAM]) delete rest[p];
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

  /** The run and step a request Focus sent names (`replyTo.ref`: "run/item", or a run alone). */
  function askerOf(h) {
    const ref = h?.replyTo?.ref ?? "";
    const cut = ref.indexOf("/");
    return cut >= 0 ? { runId: ref.slice(0, cut), item: ref.slice(cut + 1) } : { runId: ref, item: null };
  }

  /**
   * Keep requests and runs in step (on load and after every change to the runbook's data):
   * - a request accepted here whose run has ended is answered with the run's outcome; one whose run is gone, abandoned;
   * - a request a run's step sent is cancelled when the run has ended, is gone, or no longer waits on it;
   * - a reply to a request a run waits on is taken into its step (`replies`: { runId, id } for the page to take);
   * - `?handoff=` back to a request already accepted here opens its run, and `?asked=` (from the item that answers a
   *   request a run sent) opens the run that asked (returned as `runId`).
   * @param {object} data the runbook's data; `contexts`: the import's map from old context ids to runs.
   */
  function reconcile(data, contexts = {}) {
    if (!store.ready) return { replies: [], runId: null };
    for (const h of store.acceptedBy("focus")) {
      const runId = runForRequest(data, h, contexts);
      const run = runId ? data.runs[runId] : undefined;
      if (run?.endedAt) store.reply(h.id, requestOutcome(data, runId));
    }
    store.settleAccepted("focus", (h) => !!runForRequest(data, h, contexts));
    const waitedOn = new Map();
    for (const run of Object.values(data.runs)) {
      if (!run || run.endedAt) continue;
      for (const a of asksOf(run)) waitedOn.set(a.id, { runId: run.id, ask: a });
    }
    store.cancelOrphans("focus", (h) => waitedOn.has(h.id));
    const replies = [];
    for (const [id, { runId, ask }] of waitedOn) {
      if (ask.taken) continue;
      const h = store.get(id, "focus");
      if (!h || h.reply) replies.push({ runId, id });
    }
    let runId = null;
    const asked = queryId(ASKED_QUERY_PARAM);
    if (asked) {
      const h = store.get(asked, "focus");
      const r = h ? askerOf(h).runId : null;
      runId = r && data.runs[r] && !data.runs[r].endedAt ? r : null;
      stripQuery(ASKED_QUERY_PARAM);
      return { replies, runId };
    }
    const id = handoffId.value;
    if (!id || store.peek(id, "focus")) return { replies, runId: null };
    stripQuery();
    const h = store.get(id, "focus");
    return { replies, runId: h && h.to.tool === "focus" ? runForRequest(data, h, contexts) : null };
  }

  // --- Asking ---------------------------------------------------------------

  /** The tool (not Focus) that serves `want` for these steps, or null. */
  const serverFor = (want, steps = []) => toolsFor(want, steps).find((t) => t.id !== "focus") ?? null;
  const thinker = computed(() => serverFor(WANTS.THINK));
  const chooser = computed(() => serverFor(WANTS.CHOOSE_STEPS));
  const keeper = computed(() => serverFor(WANTS.KEEP));
  /** Something can think a step through and send words (or steps) back. */
  const canDecomposeElsewhere = computed(() => thinker.value != null);
  /** Something can supply saved steps. */
  const canPickSteps = computed(() => chooser.value != null);
  /** Something can keep a level's steps. */
  const canSaveSteps = computed(() => keeper.value != null);

  /** What a step can ask, by verb, with the tool that would answer (for the Ask sheet). */
  const askOptions = computed(() => [
    thinker.value && { want: WANTS.THINK, tool: thinker.value, label: `Think it through in ${thinker.value.name}`, hint: "Words or a link come back to this step." },
    chooser.value && { want: WANTS.CHOOSE_STEPS, tool: chooser.value, label: `Choose a routine in ${chooser.value.name}`, hint: "It runs at this step." },
    keeper.value && { want: WANTS.KEEP, tool: keeper.value, label: `Keep these steps as a routine`, hint: `${keeper.value.name} keeps this level's steps.` },
  ].filter(Boolean));

  /**
   * The step of a run asks another tool: `want`, the step's words and where it is (`breadcrumb`), and for "keep" the
   * steps to keep. Returns `{ id, route }` (the request, and the route that opens it), or null when nothing serves it.
   */
  function ask(want, { focus, breadcrumb, runId, itemId, seq, steps, title } = {}) {
    const plan = cleanSteps(steps ?? []);
    const target = serverFor(want, plan);
    const body = focusToRequest({ focus: title ?? focus, breadcrumb });
    if (!target || !body || !runId || !itemId) return null;
    const r = rb.askFrom({ runId, item: itemId, seq, message: { to: { tool: target.id }, want, ...body, ...(plan.length && { steps: plan }) } });
    return r.ok ? { id: r.handoff.id, route: store.routeFor(r.handoff) } : null;
  }

  /** Ask for the step to be thought through. */
  const sendDecompose = (args) => ask(WANTS.THINK, args);
  /** Ask for saved steps for the step. */
  const sendPickSteps = (args) => ask(WANTS.CHOOSE_STEPS, args);
  /** Hand a level's steps over to be kept as a routine; the step waits for its name. */
  const sendSaveSteps = (args) => ask(WANTS.KEEP, args);

  /**
   * Where a request a run sent stands:
   *   { status: "waiting" }        no reply yet
   *   { status: "ready", steps }   the reply carries steps to take up
   *   { status: "answered" }       answered with no steps (its words are on the step)
   *   { status: "dropped" }        it came back abandoned, or is gone
   * plus `sourceName` (the receiving tool, for wording), `item` (the step that asked), `words` (what it asked), and
   * `routine` when the steps are a routine of the runbook's (the library answers with its tag, slice 4: Focus and the
   * library are views on the one runbook store, so the routine itself is run rather than a copy of its steps).
   */
  function askState(id) {
    if (!id) return null;
    const h = store.get(id, "focus");
    const sourceName = getTool(h?.to.tool)?.name ?? "";
    const { item } = askerOf(h);
    const words = h?.text ?? "";
    if (!h) return { status: "dropped", steps: [], sourceName, item, words };
    const reply = store.replyFor(id, "focus");
    if (!reply) return { status: "waiting", steps: [], sourceName, item, words, consumed: !!h.consumedAt };
    if (reply.outcome === "abandoned") return { status: "dropped", steps: [], sourceName, item, words };
    const steps = cleanSteps(reply.steps ?? []);
    const routine = h.want === WANTS.CHOOSE_STEPS ? routineOfTag(reply.tag) : null;
    return steps.length ? { status: "ready", steps, sourceName, item, words, routine } : { status: "answered", steps: [], sourceName, item, words };
  }

  /** Route to the item that answers a request a run sent (the receiver, with the request: it opens that item). */
  function routeForAsk(id) {
    const h = id ? store.get(id, "focus") : null;
    return h ? store.routeFor(h) : null;
  }

  /** Route back to the tool and item that asked for the run this request made (one tap back from a run). */
  function routeBackFor(handoffIdOfRun) {
    const h = handoffIdOfRun ? store.get(handoffIdOfRun, "focus") : null;
    return h?.replyTo ? { route: store.routeBack(h), name: getTool(h.replyTo.tool)?.name ?? "" } : null;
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
    askOptions,
    ask,
    sendDecompose,
    sendPickSteps,
    sendSaveSteps,
    askState,
    routeForAsk,
    routeBackFor,
  };
}
