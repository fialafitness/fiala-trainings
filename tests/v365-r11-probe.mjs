// v365's check round 11 (v365-r11.test.js runs it in its own process, in Los Angeles's zone): her record as his v364 device leaves it on release day (v364
// has no closed days: it writes her start and her plan, never `waits`), then one change on a v365 device of his, with the app's own code. a: v364's Starts >
// Today over her closed days, then Ends > Select Date (endsTo). b: the same, then the Plan pop-up's pick of another Time package (its own change handler).
// c: v364 moved her start a day earlier, still ahead, then Ends. d: v364 switched her to 10 Sessions (or None) the day her closed days began, then the
// Plan pop-up's pick of a Time package today. e: all on v365: her start moved back into her closed days, Ends on a day of hers, so the stretch she is in
// began on one of her closed days, then the package builder's Renew -> Pause (its own Save), which moves her start to that stretch. What her app lists and
// what his Notifications call Missed. Made-up people only.
import { load } from "./load.js";
import { byId, el } from "./env.js";
const H = {}; { const b = el("select"); b.addEventListener = (t, fn) => { (H[t] ||= []).push(fn); }; byId.set("planSel", b); }   // the Plan pop-up's own handlers
const pickPlan = (id) => { for (const fn of [...(H.change || [])]) fn({ target: { value: id } }); };
const { laToday } = await import("../app/util.js");
const { TEMPLATES_ID, startPlan, planSwitch, planDates } = await import("../app/model.js");
const app = await load();
const { fns, maps } = app;
const L = laToday(), day = (n) => { const d = new Date(L + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n, h = 10) => new Date(Date.parse(day(n) + "T" + String(h).padStart(2, "0") + ":00:00")).toISOString();
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null }, P6 = { id: "p6w", name: "6-Week Program", kind: "monthly", length: 6, unit: "weeks", size: null };
const S10 = { id: "s10", name: "10 Sessions", kind: "sessions", size: 10, inPerson: true }, R4 = { id: "r4", name: "Monthly Renew", kind: "monthly", length: 4, unit: "weeks", whenDone: "renew", size: null };
const row = (id) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "5", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const w = (id, n) => ({ id, clientId: "c1", title: id, date: day(n), createdAt: at(-30), completedAt: null, skippedAt: null, rows: [row("r" + id)] });
function page(c, { client = false, list = [] } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...P40 }, { ...P6 }, { ...S10 }, { ...R4 }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, ...JSON.parse(JSON.stringify(c)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const herList = () => fns.clientTrainings("c1").map((t) => t.title).sort();
const misses = (c) => fns.clientNews(c).others.filter((o) => o.k === "miss").map((o) => o.t.title).sort();
const after = (list) => { const c = maps.clients.get("c1"), o = { startedOn: c.plan ? c.plan.startedOn : null, marked: (c.waits || []).some((x) => x.start), hisMisses: misses(c) }; page({ plan: c.plan, waits: c.waits }, { client: true, list }); o.her = herList(); return o; };
const out = { today: fns.today(), la: L };
const five = [w("D-1 before", -1), w("D0 today", 0), w("D1", 1), w("D2", 2), w("D3", 3)];
const v364 = (startOn) => ({ plan: startPlan({ ...P40 }, day(startOn)), waits: [{ from: L, to: day(3), at: at(0, 0) }] });   // Tuesday on the Mac: Starts 3 days on (closed from today); then his v364 device moved it
{ const c = page(v364(0), { list: five }); await fns.endsTo("c1", "p40", planDates(c.plan, L).start, day(44)); out.a = after(five); }
{ page(v364(0), { list: five }); pickPlan("p6w"); out.b = after(five); }
{ const c = page(v364(2), { list: five }); await fns.endsTo("c1", "p40", planDates(c.plan, L).start, day(44)); out.c = after(five); }
for (const k of ["sess", "none"]) {   // yesterday on the Mac: Starts 3 days on (closed from yesterday); his v364 device then switched her (its own planSwitch, no closed days)
  const sw = planSwitch({ plan: startPlan({ ...P40 }, day(2)) }, k === "sess" ? S10 : null, [], day(-1));
  page({ plan: sw.plan, ...(sw.planHistory ? { planHistory: sw.planHistory } : {}), waits: [{ from: day(-1), to: day(2), at: at(-1, 9) }] }, { list: five }); pickPlan("p6w"); out["d_" + k] = after(five);
}
{ const list = [w("D-3", -3), w("D-1", -1), w("D0 today", 0), w("D1", 1)];
  const c = page({ plan: startPlan({ ...R4 }, day(-4)), waits: [{ from: day(-5), to: day(0), at: at(-5, 9), start: day(-4) }] }, { list });   // closed since 5 days ago, her start (today's) moved back to 4 days ago: marked
  await fns.endsTo("c1", "r4", planDates(c.plan, L).start, day(-2)); const ended = { startedOn: maps.clients.get("c1").plan.startedOn };
  page({ plan: maps.clients.get("c1").plan, waits: maps.clients.get("c1").waits }, { client: true, list }); ended.her = herList();
  page({ plan: maps.clients.get("c1").plan, waits: maps.clients.get("c1").waits }, { list }); fns.showPackages(); fns.openPk("r4", tap); document.getElementById("pkDone").value = "pause"; fns.pkSave(tap);
  out.e = { ended, ...after(list) };
  out.e.moved = out.e.startedOn === day(-1); out.e.ended.at4 = ended.startedOn === day(-4); delete out.e.startedOn; delete out.e.ended.startedOn;
}
stop();
console.log(JSON.stringify(out));
process.exit(0);
