// Export (slice 6): the runbook store's backup handed to the browser as a file to keep. Writes nothing in the app.
import { useRunbookStore } from "./store/runbookStore";

/** Saves a backup of everything in `mindstream_runbook` as a .json download. Answers { ok, name?, message? }. */
export async function saveBackup(store = useRunbookStore()) {
  if (!(await store.hydrate())) return { ok: false, message: store.loadError ?? "The data could not be read." };
  const out = await store.exportBackup();
  if (!out.ok) return { ok: false, message: "The data is still loading." };
  const url = URL.createObjectURL(new Blob([out.text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = out.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, name: out.name };
}
