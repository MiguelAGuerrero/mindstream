<script setup>
// Log (roadmap Revisions 94 and 95): what routines gave, each time, as entries. A view on the runbook's runs, as Focus
// is: it owns no data. Two views on one page:
//   list     every routine with entries (/log), and Start a log
//   entries  one routine's entries (/log?routine=<id>), a part corrected in place (Done or Cancel; Undo after)
// Add an entry (or Start a log) starts the routine's run in Focus; a run left halfway is ended where runs are.
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useRunbook } from "../runbook/useRunbook";
import { routineList } from "../runbook/routineViews";
import { logList, logOf } from "../runbook/log";
import LogEntries from "./LogEntries.vue";

const route = useRoute();
const router = useRouter();
const rb = useRunbook();
const loaded = computed(() => rb.ready);

const routines = computed(() => (loaded.value ? routineList(rb.data) : []));
const logs = computed(() => (loaded.value ? logList(rb.data) : []));
const routineId = computed(() => (typeof route.query.routine === "string" ? route.query.routine : null));
const row = computed(() => (routineId.value ? routines.value.find((r) => r.id === routineId.value) ?? null : null));
const log = computed(() => (row.value ? logOf(rb.data, row.value.id) : null));

const REFUSED = { gone: "That is gone.", cannot: "That can't be done here." };
const refusal = ref("");
function said(r) {
  if (r && !r.ok && r.reason !== "loading") refusal.value = REFUSED[r.reason] ?? REFUSED.cannot;
  return r;
}
const openedAt = Date.now();
const notice = computed(() => (refusal.value ? { text: refusal.value, undo: false } : rb.notice && rb.notice.at >= openedAt ? rb.notice : null));
function closeNotice() {
  refusal.value = "";
  rb.dismissNotice();
}

const day = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};
const count = (n) => `${n} ${n === 1 ? "entry" : "entries"}`;

function openLog(id) {
  router.push({ name: "log", query: { routine: id } });
}
/** Add an entry: the routine's run goes on (or its open one is resumed), and Focus shows it. */
function start(r) {
  const res = r.runId ? rb.resumeRun({ runId: r.runId, putDown: true }) : rb.startRoutine({ routineId: r.id, putDown: true });
  if (!said(res).ok) return;
  router.push({ name: "focus", query: { run: res.runId ?? r.runId } });
}

// Start a log: pick a routine; its first entry starts in Focus. Close starts nothing.
const picking = reactive({ open: false, query: "" });
const fold = (s) => String(s ?? "").toLowerCase();
const pickable = computed(() => routines.value.filter((r) => r.steps && fold(r.words).includes(fold(picking.query).trim())));
function pick(r) {
  picking.open = false;
  picking.query = "";
  start(r);
}

const correct = ({ runId, each, name, text }) => said(rb.correctEntry({ runId, each, name, text }));
</script>

<template>
  <v-main>
    <v-container class="py-6 log-page" style="max-width: 720px">
      <template v-if="loaded">
        <LogEntries
          v-if="log"
          :key="`log-${log.routineId}`"
          :log="log"
          :run-id="row.runId"
          :can-start="row.steps > 0"
          @close="router.push({ name: 'log' })"
          @routine="router.push({ name: 'workflows', query: { id: log.routineId } })"
          @start="start(row)"
          @correct="correct"
        />
        <section v-else aria-label="Logs">
          <p v-if="routineId" class="text-medium-emphasis mb-4">That routine is not here any more.</p>
          <header class="log-list__head">
            <div class="log-list__head-text">
              <h1 class="log-list__title">Log</h1>
              <p class="log-list__sub">What your routines gave, each time.</p>
            </div>
            <v-btn variant="outlined" prepend-icon="mdi-plus" @click="picking.open = true">Start a log</v-btn>
          </header>
          <p v-if="!logs.length" class="log-list__sub">No entries yet. Each time you finish a routine, what it gives is kept here.</p>
          <ul v-else class="log-list">
            <li v-for="l in logs" :key="l.routineId">
              <button type="button" class="log-list__row" @click="openLog(l.routineId)">
                <span class="log-list__name">{{ l.words }}</span>
                <span class="log-list__what">{{ count(l.count) }} · last {{ day(l.at) }}</span>
                <span class="log-list__line">{{ l.line }}</span>
              </button>
            </li>
          </ul>
        </section>
      </template>
    </v-container>

    <v-dialog v-model="picking.open" max-width="520" scrollable scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" aria-label="Start a log">
        <v-card-title class="px-6 pt-6 pb-1">Start a log</v-card-title>
        <v-card-text class="px-6 py-3">
          <p class="text-body-medium text-medium-emphasis mt-0 mb-3">Pick the routine. Its first entry starts in Focus.</p>
          <v-text-field v-if="routines.length > 5" v-model="picking.query" label="Find" variant="outlined" density="compact" hide-details class="mb-3" />
          <p v-if="!pickable.length" class="text-body-medium text-medium-emphasis">{{ routines.length ? "None match." : "No routines yet: make one in Routines." }}</p>
          <ul v-else class="log-pick">
            <li v-for="r in pickable" :key="r.id">
              <button type="button" class="log-pick__row" @click="pick(r)">{{ r.words }}</button>
            </li>
          </ul>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-spacer />
          <v-btn variant="text" @click="picking.open = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar :model-value="!!notice" :timeout="5000" location="bottom" @update:model-value="(v) => { if (!v) closeNotice(); }">
      {{ notice?.text }}
      <template #actions>
        <v-btn v-if="notice?.undo && rb.undo" variant="text" color="primary" @click="rb.undoLast()">Undo</v-btn>
      </template>
    </v-snackbar>
  </v-main>
</template>

<style scoped>
.log-list__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
.log-list__head-text {
  min-width: 0;
}
.log-list__title {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
}
.log-list__sub {
  margin: 0;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.log-list,
.log-pick {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--ms-border);
}
.log-list li,
.log-pick li {
  border-bottom: 1px solid var(--ms-border);
}
.log-list__row,
.log-pick__row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-height: 52px;
  padding: 10px 4px;
  border: none;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
  font-size: 1rem;
}
.log-list__name {
  font-size: 1rem;
  font-weight: 500;
  overflow-wrap: anywhere;
}
.log-list__what,
.log-list__line {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.log-list__line {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
