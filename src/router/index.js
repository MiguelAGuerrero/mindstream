import { createRouter, createWebHistory } from "vue-router";
import { installPageTransition } from "./pageTransition";
import DashboardPage from "../dashboard/DashboardPage.vue";
// Each tool loads only when opened (Phase 5: code-split the routes).
const ThinkPadLayout = () => import("../thinkpad/ThinkPadLayout.vue");
const ThinkPadPage = () => import("../thinkpad/ThinkPadPage.vue");
const FocusLayout = () => import("../focus/FocusLayout.vue");
const FocusRunnerPage = () => import("../focus/FocusRunnerPage.vue");
const WorkflowsPage = () => import("../workflows/WorkflowsPage.vue");
// Goals (slice 5 of Goals, roadmap Revision 59).
const GoalsPage = () => import("../goals/GoalsPage.vue");
// Log (roadmap Revisions 94 and 95).
const LogPage = () => import("../log/LogPage.vue");
// Import and export (roadmap Revision 48, slice 6): reached from Home's ⋯ menu.
const RunbookDataPage = () => import("../runbook/RunbookDataPage.vue");

const routes = [
  {
    path: "/",
    name: "home",
    component: DashboardPage,
    meta: { depth: 0 }, // tools default to depth 1; sets which way pages swipe
  },
  {
    path: "/thinkpad",
    component: ThinkPadLayout,
    children: [{ path: "", name: "thinkpad", component: ThinkPadPage }],
  },
  {
    path: "/focus",
    component: FocusLayout,
    children: [{ path: "", name: "focus", component: FocusRunnerPage }],
  },
  {
    path: "/workflows",
    name: "workflows",
    component: WorkflowsPage,
  },
  {
    path: "/goals",
    name: "goals",
    component: GoalsPage,
  },
  {
    path: "/log",
    name: "log",
    component: LogPage,
  },
  {
    path: "/data",
    name: "data",
    component: RunbookDataPage,
  },
  // Its address before slice 6.
  { path: "/runbook", redirect: "/data" },
  { path: "/:pathMatch(.*)*", redirect: "/" },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL), // "/" locally, "/mindstream/" on Pages
  routes,
});

installPageTransition(router);

export default router;
