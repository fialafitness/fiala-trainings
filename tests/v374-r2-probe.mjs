// Run by v374-r2.test.js: v374's check round 2 in the real page (headless Chrome), made-up people. B-2: no Add note on a child's workout, and
// the conversation sheet refuses one; B-3: a parent's Don't Allow at 12, the record still on file at 13: the child card and Delete Client, never the
// offer to give her the app; B-11: 13 with no parent's answer, holding what she logged under 13: the same, in its own words; B-5: the bar's copy
// under the swipe back has no red dot on a child's disc; B-6: a waiting child's package days (Starts) open, with none of her workouts on them;
// B-10: the Parent or guardian row asks first over an agreement; B-1 (its addendum): a record never made a child is asked the conversion
// question whatever it holds; B-9: the question names his own private notes about her.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0, Y = new Date().getFullYear();
  const closeAlerts = async () => { for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(250); };
  const jane = () => maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "+1 555 0100", unit: "lb", notes: { log: [] } });
  const AGREED = { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } };
  const kid = { name: "Mia Smith", first: "Mia", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 9) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c2" }, choices: AGREED };
  const calls = [], stub = { rpc: (name, args) => { calls.push({ name, args: JSON.parse(JSON.stringify(args)) }); return Promise.resolve({ data: null, error: null }); } };
  /* B-2: an agreed child's workout: no Add Note; the sheet opened another way stays shut. The contrast: an adult's workout has it */
  __seed({ view: "training", rows: [{ id: "a", label: "1", name: "Goblet Squat" }], c: kid }); jane(); fns.render(); await __wait(300);
  { const b = document.querySelector("#rows .add-note"); o.b2 = { view: i.get().view.name, addNote: !!b && vis(b) }; const t = maps.trainings.get("t1"); fns.openPosts(t, { rows: t.rows }); await __wait(400); o.b2.sheet = !$("postSheet").hidden; }
  __seed({ view: "training", rows: [{ id: "a", label: "1", name: "Goblet Squat" }] }); fns.render(); await __wait(300);
  { const b = document.querySelector("#rows .add-note"); o.b2.adult = !!b && vis(b); }
  /* B-5: the bar's copy of a child's page: no red dot (the page has none) */
  __seed({ view: "client", c: kid }); jane(); fns.render(); await __wait(250);
  { const b = fns.barCopy("client/c1||"), md = b && b.querySelector("#meDisc"); o.b5 = { page: $("meDisc").classList.contains("needs"), copy: md ? md.classList.contains("needs") : null }; }
  /* B-3: 13 now, her parent said no at 12 */
  __seed({ view: "client", c: { ...kid, birthday: (Y - 13) + "-01-01", choices: { child: { state: "declined", at: "2026-06-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" } } } }); jane(); fns.render(); await __wait(250);
  o.b3 = { canPlan: fns.canPlan(maps.clients.get("c1")), card: vis($("childCard")), title: T($("childCardTitle")), btn: T($("childCardBtn")), gym: vis($("gymBtn")), coaching: !$("tabbar").querySelector('button[data-tab="notes"]').hidden, dot: $("meDisc").classList.contains("needs"), sub: T($("cSub")) };
  $("meDisc").click(); await __wait(250); $("cardPersonal").click(); await __wait(250);
  Object.assign(o.b3, { teen: vis($("cTeenFoot")), email: vis($("cEmail")), change: vis($("cParentChange")) });
  await fns.goBackNow(); await __wait(200); $("cardPrivacy").click(); await __wait(250);
  Object.assign(o.b3, { childList: vis($("childPrivList")), val: T($("childPrivVal")), del: vis($("childDelBtn")), consent: vis($("cardPrivList")) }); await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(250);
  /* B-11: 13 now, no parent's answer, holding a workout she logged in her own app while under 13 */
  __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Squat", logSeq: 3, setsDone: 3, weights: [50, 50, 50], repsDone: [8, 8, 8], done: true }], t: { date: (Y - 1) + "-11-30", completedAt: (Y - 1) + "-11-30T18:00:00.000Z", completedBy: "client" }, c: { ...kid, birthday: (Y - 13) + "-01-01", choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-12-15T10:00:00.000Z", by: "coach" }] } } }); jane(); fns.render(); await __wait(250);
  o.b11 = { canPlan: fns.canPlan(maps.clients.get("c1")), card: vis($("childCard")), title: T($("childCardTitle")), text: T($("childCardText")), btn: T($("childCardBtn")), shown: $("vClient").querySelectorAll("#todayList li, #nextList li, #missList li").length, gym: vis($("gymBtn")), coaching: !$("tabbar").querySelector('button[data-tab="notes"]').hidden, dot: $("meDisc").classList.contains("needs"), sub: T($("cSub")) };
  $("meDisc").click(); await __wait(250); $("cardPrivacy").click(); await __wait(250);
  Object.assign(o.b11, { val: T($("childPrivVal")), del: vis($("childDelBtn")), agree: vis($("childAgreeLi")) }); await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(250);
  /* B-6: a waiting child's 4-week plan: Starts' Select Date opens the days, with none of her workouts on them */
  __seed({ view: "client", t: { date: fns.today() }, c: { ...kid, choices: { log: [] }, plan: { id: "pk1", name: "4-week plan", kind: "monthly", startedOn: fns.today(), length: 4, unit: "weeks", whenDone: "pause" } } }); jane(); fns.render(); await __wait(250);
  $("meDisc").click(); await __wait(250); $("cardPlanAccess").click(); await __wait(300);
  { const sb = $("planStart"); if (sb) { sb.click(); await __wait(400); const sel = [...document.querySelectorAll("#whenPop .wopt")].find((x) => /Select Date/.test(T(x))); if (sel) { sel.click(); await __wait(500); } }
    o.b6 = { days: !$("datePick").hidden, alert: T(document.querySelector(".pa-title")), chips: $("dpGrid").querySelectorAll(".day-ev").length }; await closeAlerts(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(400); }
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(250);
  /* B-10: an agreed child whose parent isn't a client: the row asks first; Cancel changes nothing */
  __seed({ view: "client", c: { ...kid, name: "Leo Lee", first: "Leo", last: "Lee", parent: { name: "Chris Lee", phone: "+1 555 0142", email: "chris@example.com" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Chris Lee", via: "coach" } } } }); fns.render(); await __wait(250); i.set({ sb: stub });
  $("meDisc").click(); await __wait(250); $("cardPersonal").click(); await __wait(300); $("cParentRow").click(); await __wait(500);
  o.b10 = { ask: $("askSheet").hidden ? null : T($("askTitle")), pick: !$("pickSheet").hidden }; if (!$("askSheet").hidden) { $("askNo").click(); await __wait(400); }
  Object.assign(o.b10, { calls: calls.filter((c) => c.name === "coach_make_child").length, parent: maps.clients.get("c1").parent.name, state: (maps.clients.get("c1").choices.child || {}).state || null }); i.set({ sb: null });
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(250);
  /* B-1 (addendum) and B-9: a record never made a child (a date under 13 stored before v373, no parent chosen, no sign-in of her own): Choose asks the conversion question first, naming his notes */
  __seed({ view: "client", c: { name: "Ava Smith", first: "Ava", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 10) + "-04-02", goals: "Swim", notes: { log: [{ id: "n1", at: "2026-11-20T10:00:00.000Z", text: "Knee", by: "coach" }] }, choices: { log: [] } } }); fns.render(); await __wait(300); await closeAlerts(); if (!$("askSheet").hidden) { $("askNo").click(); await __wait(400); }
  o.b1 = { card: vis($("childCard")), btn: T($("childCardBtn")) }; $("childCardBtn").click(); await __wait(500);
  Object.assign(o.b1, { ask: $("askSheet").hidden ? null : T($("askTitle")), text: $("askSheet").hidden ? null : T($("askText")), pick: !$("pickSheet").hidden }); if (!$("askSheet").hidden) { $("askNo").click(); await __wait(400); }
  o.errs = errs; return o; })()`), { width: 402, height: 874 });
