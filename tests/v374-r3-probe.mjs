// Run by v374-r3.test.js: v374's check round 3 in the real page (headless Chrome), made-up people. C-3: on a record of 13 still shut because no
// parent answered while she was under 13 (the card "Mia is 13 now"), the + says that card's own words, never "Until Jane agrees"; and the line a
// child's card drew over its one visible row in the Goals box (Weights in, Goals hidden) is gone.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0, Y = new Date().getFullYear();
  const closeAlerts = async () => { for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(250); };
  const jane = () => maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "+1 555 0100", unit: "lb" });
  /* C-3: 13 now, no parent's answer, a workout she logged in her own app at 12 */
  __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Squat", logSeq: 3, setsDone: 3, weights: [50, 50, 50], repsDone: [8, 8, 8], done: true }], t: { date: (Y - 1) + "-11-30", completedAt: (Y - 1) + "-11-30T18:00:00.000Z", completedBy: "client" }, c: { name: "Mia Smith", first: "Mia", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 13) + "-01-01", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c2" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-12-15T10:00:00.000Z", by: "coach" }] } } }); jane(); fns.render(); await __wait(400); await closeAlerts();
  o.c3 = { card: T($("childCardTitle")) }; while (performance.now() < 1800) await __wait(100); $("newTraining").click(); await __wait(400);   /* (childBlocked says nothing in a page's first 1.5 s: blockedAt starts at 0) */
  Object.assign(o.c3, { title: T(document.querySelector(".pa-title")), text: T(document.querySelector(".pa-text")), made: [...maps.trainings.values()].filter((t) => t.clientId === "c1").length }); await closeAlerts();
  /* the line over a child's Weights in, now first in its box */
  __seed({ view: "client", c: { name: "Leo Lee", first: "Leo", last: "Lee", email: undefined, phone: undefined, birthday: (Y - 8) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c2" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } } } }); jane(); fns.render(); await __wait(300);
  $("meDisc").click(); await __wait(300);
  { const li = $("unitSeg").closest("li"); o.line = { goals: vis($("cardGoals")), weights: vis(li), top: getComputedStyle(li).borderTopWidth };
    const pl = $("cardPlanAccess").closest("li"), pr = $("cardPrivacy").closest("li"); o.line.between = getComputedStyle(pr).borderTopWidth; o.line.planFirst = getComputedStyle(pl).borderTopWidth; }
  o.errs = errs; return o; })()`), { width: 402, height: 874 });
