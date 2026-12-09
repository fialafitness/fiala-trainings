// v365's check round 10 (v365-r10.test.js runs it in its own process, in Los Angeles's zone): his Starts moved back to a day inside her closed days, with the
// app's own startsTo. B1: her package not started (starts tomorrow), closed since 2 days ago; he picks yesterday. B2: her package began 8 days ago after closed
// days (14 to 8 days ago); Start over on 12 days ago. B3: as B1, the start moved to the day before her closed days began. What her app lists and what his
// Notifications call Missed. Made-up people only.
import { load } from "./load.js";
import { byId, el } from "./env.js";
const H = {}; for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
const answer = (id) => { for (const fn of [...(H[id] || [])]) fn({}); };
const { laToday } = await import("../app/util.js");
const { TEMPLATES_ID, startPlan } = await import("../app/model.js");
const app = await load();
const { fns, maps } = app;
const BASE = laToday();
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n, h = 10) => new Date(Date.parse(day(n) + "T" + String(h).padStart(2, "0") + ":00:00")).toISOString();
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
const row = (id) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "5", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const w = (id, n) => ({ id, clientId: "c1", title: id, date: day(n), createdAt: at(-30), completedAt: null, skippedAt: null, rows: [row("r" + id)] });
function page(c, { client = false, list = [] } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...P40 }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, ...JSON.parse(JSON.stringify(c)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const herList = () => fns.clientTrainings("c1").map((t) => t.title).sort();
const misses = (c) => fns.clientNews(c).others.filter((o) => o.k === "miss").map((o) => o.t.title).sort();
const out = { today: fns.today(), la: laToday() };
{ const list = [w("D-2 legs", -2), w("D-1 upper", -1), w("D0 today", 0), w("D+1 first", 1)];
  const rec = { plan: startPlan({ ...P40 }, day(1)), waits: [{ from: day(-2), to: day(1), at: at(-2, 9) }] };
  page(rec, { list }); await fns.startsTo("c1", "p40", day(-1)); const c = maps.clients.get("c1");
  out.b1 = { startedOn: c.plan.startedOn === day(-1), hisMisses: misses(c) }; page({ plan: c.plan, waits: c.waits }, { client: true, list }); out.b1.her = herList(); }
{ const list = [w("D-13", -13), w("D-12", -12), w("D-10", -10), w("D-9", -9), w("D-8 first", -8), w("D-1", -1)];
  const rec = { plan: startPlan({ ...P40 }, day(-8)), waits: [{ from: day(-14), to: day(-8), at: at(-14, 9) }] };
  page(rec, { client: true, list }); const before = herList(); let c = page(rec, { list }); const missBefore = misses(c);
  const pr = fns.startsTo("c1", "p40", day(-12)); await new Promise((r) => setTimeout(r, 600)); answer("askYes"); await pr; await new Promise((r) => setTimeout(r, 50));
  c = maps.clients.get("c1"); out.b2 = { startedOn: c.plan.startedOn === day(-12), sameNews: JSON.stringify(misses(c)) === JSON.stringify(missBefore) };
  page({ plan: c.plan, waits: c.waits }, { client: true, list }); out.b2.sameList = JSON.stringify(herList()) === JSON.stringify(before); out.b2.her = herList(); }
{ const list = [w("D-3 before", -3), w("D-2 legs", -2), w("D-1 upper", -1), w("D0 today", 0), w("D+1 first", 1)];
  const rec = { plan: startPlan({ ...P40 }, day(1)), waits: [{ from: day(-2), to: day(1), at: at(-2, 9) }] };
  page(rec, { list }); await fns.startsTo("c1", "p40", day(-3)); const c = maps.clients.get("c1");
  out.b3 = { startedOn: c.plan.startedOn === day(-3), hisMisses: misses(c) }; page({ plan: c.plan, waits: c.waits }, { client: true, list }); out.b3.her = herList(); }
stop();
console.log(JSON.stringify(out));
process.exit(0);
