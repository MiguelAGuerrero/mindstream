import { onMounted } from "vue";
import { useRunbookStore } from "./store/runbookStore";

/**
 * The runbook store, read from its database once, and Focus's old contexts brought in as runs the first time (slice 3:
 * a one-time import, marked done in the runbook's own database). Wherever runs are shown: Home and Focus.
 */
export function useRunbook() {
  const store = useRunbookStore();
  onMounted(async () => {
    if (await store.hydrate()) await store.importFocusContexts();
  });
  return store;
}
