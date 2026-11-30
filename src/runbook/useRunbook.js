import { onMounted } from "vue";
import { useRunbookStore } from "./store/runbookStore";

/**
 * The runbook store, read from its database once, and brought in the first time (each a one-time import, marked done
 * in the runbook's own database): Focus's old contexts as runs (slice 3), and the routine library's old workflows as
 * routines, or the starter routines into a library that never had them (slice 4). Wherever runs or routines are shown:
 * Home, Focus and the library.
 */
export function useRunbook() {
  const store = useRunbookStore();
  onMounted(async () => {
    if (!(await store.hydrate())) return;
    await store.importFocusContexts();
    await store.importWorkflows();
  });
  return store;
}
