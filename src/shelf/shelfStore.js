// The shelf's store (roadmap §4.3): the workspace's tray of text in transit.
// Owned by the shell; tools only add to it through Send.
//
// Since slice 5 of the runbook merge its items are kept in the runbook's
// IndexedDB database (store `shelf`), held by the runbook store beside the
// requests between tools (wire.js). They were in localStorage
// (`mindstream.shelf`) before and were brought in once. Until the database has
// been read the shelf reads empty and `add` is refused (false).
import { defineStore } from "pinia";
import { computed } from "vue";
import { addShelfItem, removeShelfItem } from "./shelf.js";
import { useRunbookStore } from "../runbook/store/runbookStore.js";
import { shelfList, withRecords } from "../runbook/wire.js";

let seq = 0;

export const useShelfStore = defineStore("shelf", () => {
  const rb = useRunbookStore();
  /** The items, newest first. */
  const items = computed(() => (rb.ready ? shelfList(rb.wire) : []));

  function add({ text, from = null } = {}) {
    if (!rb.ready) return false;
    const list = items.value;
    const next = addShelfItem(list, { text, from }, { id: `shelf:${Date.now().toString(36)}:${seq++}`, now: new Date().toISOString() });
    if (next === list) return false;
    return rb.putWire({ wire: withRecords(rb.wire, "shelf", { [next[0].id]: next[0] }) }).ok === true;
  }

  function remove(id) {
    if (!rb.ready) return;
    if (removeShelfItem(items.value, id) === items.value) return;
    rb.putWire({ wire: withRecords(rb.wire, "shelf", { [id]: null }) });
  }

  return { items, add, remove };
});
