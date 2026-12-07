<script setup>
// App shell — global app bar on the launcher; feature layouts own their chrome.
// ThinkPad: thinkpad/ThinkPadLayout, Focus: focus/FocusLayout. Each tool is its
// own full-screen route; the shell only provides storage, theme and settings.
// Provides the app-level focusUi instance (/focus expand mode or a running
// session hides the app bar).

import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDisplay } from "vuetify";
import { emitAudioEvent } from "./sfx";
import { provideFocusUi } from "./focus/composables/useFocusUi";
import PwaShell from "./pwa/PwaShell.vue";
import DataMenu from "./runbook/DataMenu.vue";

const route = useRoute();
const router = useRouter();
const focusUi = provideFocusUi();

const isHomeRoute = computed(() => route.name === "home");
// Hidden on /focus in expand mode and while a focus session runs: the brain
// icon is the only way back to the launcher, so nothing but the session's own
// end/pause controls exits (that route's chrome reads the app-level focusUi).
const { smAndDown } = useDisplay(); // a lower bar on phones (mobile-first)
// The ThinkPad screen has one thin bar of its own (ThinkPadAppBar), carrying
// the way home, so the page gets the screen (Revision 32; on desktop too since
// Revision 56).
const showAppBar = computed(
  () =>
    !(route.name === "focus" && (focusUi.expanded || focusUi.sessionActive)) &&
    route.name !== "thinkpad",
);
const showPreloader = ref(true);

// A screen that is still loading shows a thin progress line instead of a blank page.
const routeLoading = ref(false);
let loadingTimer = null;
router.beforeEach(() => {
  clearTimeout(loadingTimer);
  loadingTimer = setTimeout(() => { routeLoading.value = true; }, 120);
});
router.afterEach(() => { clearTimeout(loadingTimer); routeLoading.value = false; });
router.onError(() => { clearTimeout(loadingTimer); routeLoading.value = false; });

function goHome() {
  emitAudioEvent("home", "goHome");
  router.push({ name: "home" });
}

</script>

<template>
  <v-app>
    <v-app-bar class="ms-appbar" :class="{ 'ms-topbar': showAppBar }" color="background" :height="smAndDown ? 52 : 68" :model-value="showAppBar">
      <div class="ms-appbar-content">
        <div class="app-icon">
          <v-btn icon="mdi-brain" variant="text" title="Home" aria-label="Home" @click="goHome" />
        </div>
        <div class="ms-appbar-right">
          <span class="text-title-medium font-weight-medium">Mindstream</span>
        </div>
        <!-- Home only: Import a runbook backup, Export a backup (slice 6; no app-wide settings page yet). -->
        <div v-if="isHomeRoute" class="ms-appbar-end">
          <DataMenu />
        </div>
      </div>
    </v-app-bar>
    <v-progress-linear
      v-if="routeLoading"
      indeterminate
      color="primary"
      height="3"
      class="ms-route-loading"
      aria-label="Loading"
    />
    <!-- Page changes swipe via the View Transitions API (router/pageTransition.js). -->
    <router-view />
    <PwaShell />
  </v-app>
</template>

<style scoped>
.ms-appbar-content {
  display: flex;
  align-items: center;
  align-self: stretch;
  gap: 10px;
  flex: 1;
  min-width: 0;
  padding: 0 12px;
}

.ms-appbar-right {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.ms-appbar-end { margin-left: auto; }

/* The bar appears or goes at once: its own slide would push the page down
   while the page swipes sideways. */
.ms-appbar { transition: none !important; }

.ms-route-loading {
  position: fixed !important;
  top: env(safe-area-inset-top, 0px);
  left: 0;
  right: 0;
  z-index: 3000;
}
</style>
