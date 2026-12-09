// v365's check round 12 (v365-r12.test.js runs it in its own process, in Los Angeles's zone; this file moves Node's clock itself, to fixed instants):
// Tue Dec 8 2026 9 am, his Mac: Starts > Select Date > Fri Dec 11 on her running package (Start Over): closed days recorded. 11 am, his iPhone still on
// v364 (before its second open after the push): Starts > Today (v364 writes her start, never her closed days). 2 pm, the Mac: Starts > Fri Dec 11 again:
// a second stretch ending that Friday. Wed Dec 9 10 am, the Mac: Starts > Today (she came in early), or (thu) Starts > Select Date > Thu Dec 10; (back) then
// Thu Dec 10 10 am, the Mac: Starts > Select Date > Sat Dec 5, before her closed days; (later) the iPhone's v364 step is Starts > Select Date > Mon Dec 14
// instead. What her app hides each evening and what his Notifications call Missed; (v365) the same with no v364 step. The app's own startsTo, its question
// answered Start Over. Made-up people only.
const Real = Date; let off = 0;
class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }
F.parse = Real.parse; F.UTC = Real.UTC; globalThis.Date = F;
const at = (isoDay, h) => { off = Real.parse(isoDay + "T00:00:00Z") + (h + 8) * 3600e3 - Real.now(); };   // h o'clock in Los Angeles (PST, December)
at("2026-12-08", 9);
const { load } = await import("./load.js");
const { byId, el } = await import("./env.js");
const H = {}; for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
const answer = (id) => { for (const fn of [...(H[id] || [])]) fn({}); };
const { laToday } = await import("../app/util.js");
const { TEMPLATES_ID, startPlan } = await import("../app/model.js");
const app = await load();
const { fns, maps } = app;
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
const row = (id) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "5", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const DAYS = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"];
const list = DAYS.map((d) => ({ id: "w" + d, clientId: "c1", title: d, date: d, createdAt: "2026-11-25T17:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r" + d)] }));
let rec;
function page(client) {
  stop(); app.reset(); fns.setPreview(false); app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...P40 }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, ...JSON.parse(JSON.stringify(rec)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); return maps.clients.get("c1");
}
const save = () => { const c = maps.clients.get("c1"); rec = { plan: c.plan, ...(c.waits ? { waits: c.waits } : {}) }; };
async function starts(day) { const c = page(false); let done = false; const pr = fns.startsTo("c1", c.plan.id, day).then(() => { done = true; }); for (let i = 0; i < 80 && !done; i++) { await new Promise((r) => setTimeout(r, 25)); if (!done && (H.askYes || []).length) answer("askYes"); } await pr; save(); }
const hidden = () => { page(true); const shown = new Set(fns.clientTrainings("c1").map((t) => t.title)); return DAYS.filter((d) => !shown.has(d)); };
const missed = () => { const c = page(false); return fns.clientNews(c).others.filter((o) => o.k === "miss").map((o) => o.t.title).sort(); };
const out = {};
for (const mode of ["today", "thu", "v365", "back", "later"]) {
  rec = { plan: startPlan({ ...P40 }, "2026-11-20") }; const o = (out[mode] = {});
  at("2026-12-08", 9); await starts("2026-12-11");
  if (mode !== "v365") { at("2026-12-08", 11); const c = page(false); c.plan = startPlan({ ...c.plan, until: undefined }, mode === "later" ? "2026-12-14" : laToday()); save(); }   // v364's Starts (Today, or a later day): her plan alone
  at("2026-12-08", 14); await starts("2026-12-11");
  at("2026-12-09", 10); await starts(mode === "thu" ? "2026-12-10" : laToday()); o.startedOn = rec.plan.startedOn;
  at("2026-12-09", 23); o.wed = hidden();
  if (mode === "back") { at("2026-12-10", 10); await starts("2026-12-05"); o.startedOn = rec.plan.startedOn; at("2026-12-10", 23); o.thu = hidden(); }
  at("2026-12-11", 23); o.fri = hidden(); o.friMissed = missed();
  at("2026-12-14", 23); o.mon = hidden();
}
stop();
console.log(JSON.stringify(out));
process.exit(0);
