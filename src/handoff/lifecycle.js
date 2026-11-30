// Requests between tools: what starts one and every way it ends. See CLAUDE.md.
// Since slice 5 they are kept in the runbook's database (the runbook store saves them); a run step's own request is
// made there (`askFrom`, in src/runbook/lifecycle.js) so the step and the request are written together.
export default {
  store: "handoff",
  starts: [
    { what: "a request", start: ["create"], ends: ["answer", "decline", "reply", "cancel", "stopWaiting", "cancelOrphans"] },
    { what: "accepted work on a request", start: ["accept"], ends: ["reply", "cancel", "stopWaiting", "settleAccepted"] },
  ],
  // answeredFrom: what a sender reads to land replies; routeBack: the way back to the item that asked.
  other: ["hydrate", "peek", "get", "replyFor", "openFor", "acceptedBy", "waitingFrom", "answeredFrom", "summaryFor", "routeFor", "routeBack"],
};
