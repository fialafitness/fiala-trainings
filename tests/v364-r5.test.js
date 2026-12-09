// v364's check round 5 (checks-v316/v364/findings-r5/R5.txt): each finding with a test that fails on the build before its fix. Made-up people only.
// - R5-1: his Renew <-> Pause edit moved her plan's first day to the stretch she is in whenever any stretch was set by hand, one ahead of hers
//   too (time paid ahead): a month begun on a 29th-31st, counted again from a 30th, lost a day, and her session on its last day fell into the next;
// - R5-2: his Renew <-> Pause edit on one device and an Ends on her plan from his other device not synced since: her plan kept the old kind while
//   the package had the new one (a switch beats a field: the other device's Renew <-> Pause now takes its group, as a package switch does);
// - R5-3: Ends a few days into a later stretch of a package that pauses (under half a length) folded her stretch into the one before: Starts went
//   back a whole length and her sessions counted against the earlier stretch's, already used ("9 of 8").
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { laToday, daysLater, localIso } from "../app/util.js";
import { TEMPLATES_ID, planDates, periodSessionNo, sundayAfter } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const A = [fns.today(), laToday()].sort()[1];
const day = (n) => daysLater(A, n);
const at = (iso) => new Date(iso + "T12:00:00").toISOString();
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const $ = (id) => document.getElementById(id);
const card = () => $("planBig").textContent + " | " + $("planSmall").textContent;
const doneOn = (id, iso) => ({ id, clientId: "c1", title: "Legs " + id, date: iso, createdAt: at(iso), completedAt: at(iso), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
const plannedOn = (id, iso) => ({ id, clientId: "c1", title: "Legs " + id, date: iso, createdAt: at(day(-40)), completedAt: null, inPerson: true, skippedAt: null, rows: [] });
function page(plan, list, packages) {
  stop(); app.reset(); fns.setPreview(false); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(packages)) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); return maps.clients.get("c1");
}
const pill = (p, id) => { const r = periodSessionNo(p, [...maps.trainings.values()], maps.trainings.get(id), A); return r ? r.n + " of " + r.size : null; };

// R5-1: a package counted in months whose stretch at today would end a day early if its months were counted from that stretch's own first day
// (begun on a 29th-31st, the stretch she is in begun on a shorter month's last day: Nov 30 from Aug 31). One exists for every day of the year
// (checked for each day of 2026-2030 with 1 to 4 months), so the test always has one to try.
const monthsBack = (iso, k, dd) => { const d = new Date(iso.slice(0, 7) + "-01T12:00:00"); d.setMonth(d.getMonth() - k); if (dd > new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) return null; d.setDate(dd); return localIso(d); };
const driftCase = () => {
  for (let L = 1; L <= 12; L++) for (let back = 2 * L + 1; back <= 2 * L + 13; back++) for (const dd of [31, 30, 29]) {
    const s = monthsBack(A, back, dd); if (!s) continue;
    const r = { id: "pm", name: "Monthly", kind: "monthly", size: 8, whenDone: "renew", length: L, unit: "months", startedOn: s }, d = planDates(r, A);
    if (!d || !d.start || d.start <= s) continue;
    if (planDates({ ...r, startedOn: d.start }, A).end !== d.end) return { L, s, d };
  }
  return null;
};

test("R5-1: a package counted in months that pauses, begun on a 29th-31st, paid ahead with Ends past the stretch she is in, then switched to Renew: her stretch keeps its days, her session on its last day stays hers, and back to Pause her last day is the one he set", () => {
  const f = driftCase();
  assert.ok(f, "a package and a first day whose month would lose a day when counted from her stretch (none found for " + A + ")");
  const P = { id: "pm", name: "Monthly", kind: "monthly", size: 8, inPerson: true, length: f.L, unit: "months" };   // (a Time package that pauses carries no whenDone: pkRead writes only "renew")
  const next = planDates({ ...P, whenDone: "renew", startedOn: f.s }, daysLater(f.d.end, 1)), paid = daysLater(next.end, 7);   // a week into the stretch after next: time paid ahead, no whole stretch's end
  const c = page({ ...P, startedOn: f.s, until: f.d.end }, [doneOn("a", f.d.start), plannedOn("b", f.d.end)], [P]);
  assert.deepStrictEqual([planDates(c.plan, A).start, planDates(c.plan, A).end], [f.d.start, f.d.end], "Pause: the stretch she is in");
  fns.endsTo("c1", "pm", f.d.start, paid);
  const p = maps.clients.get("c1").plan;
  assert.strictEqual(p.until, paid, "Ends > Select Date: paid ahead");
  const r = fns.replan(p, { ...P, whenDone: "renew" }, [...maps.trainings.values()]);
  const d = planDates(r, A);
  assert.deepStrictEqual([d.start, d.end], [f.d.start, f.d.end], "Renew: the stretch she is in, as it was (" + f.L + " month(s) from " + f.s + ")");
  assert.strictEqual(pill(r, "b"), "2 of 8", "her session on her stretch's last day is still her stretch's second, never the next stretch's first");
  assert.strictEqual(r.startedOn, f.s, "Renew: her first day stays (no stretch set by hand lies before hers)");
  const back = fns.replan(r, P, [...maps.trainings.values()]);
  assert.strictEqual(back.until, paid, "back to Pause: her last day the one he set");
  assert.deepStrictEqual(planDates(back, A), planDates(p, A), "back to Pause: Starts and Ends as before the switch");
  stop();
});

// R5-2: two of his devices (merge-fields.test.js's harness): the iPad's save lands first; the Mac, not synced since, then saves its own change.
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "4b8e2f1a-1111-4c3d-9e5f-6a7b8c9d0e1f";
const coach = (sb) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, templateDraft: null, offline: false, offlineEntry: null }); };
const sync = async () => { await fns.syncDownNow(); await settle(); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" } }); app.reset(); localStorage.clear(); };
let n = 0; const bump = (s) => { s.updated_at = "2026-11-24T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const onIpad = (sb, table, id, change) => { const s = sb.tables[table].get(id); change(s.data); bump(s); };
const PKP = { id: "p2", name: "4-Week Program", kind: "monthly", size: 8, inPerson: true };   // pauses: no whenDone, as pkRead writes it
const TPL = (pk) => ({ id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 3, builtinsAdopted: 1, folders: [], packages: [pk] });
const person = (plan) => ({ id: C, name: "Jane Sample", unit: "lb", email: "jane@x.com", phone: "3105550142", notes: { log: [] }, plan });
const brief = (p) => p && { whenDone: p.whenDone, until: p.until, spans: p.spans, adjust: p.adjust };
const ipadPack = (sb, next) => { onIpad(sb, "ft_clients", C, (d) => { d.plan = fns.replan(d.plan, next, []); }); onIpad(sb, "ft_clients", TEMPLATES_ID, (d) => { d.packages = d.packages.map((p) => (p.id === next.id ? next : p)); }); };   // Settings > Packages > the package > When it's done > check (pkSave: her plan, then the package)
const macEnds = (end) => { const c = maps.clients.get(C), s = planDates(c.plan, A).start; fns.endsTo(C, c.plan.id, s, end); };   // Plan & Access > Ends > a day (the app's own endsTo)
const macCount = (by) => { const c = maps.clients.get(C); c.plan.adjust = (parseInt(c.plan.adjust, 10) || 0) + by; c.plan.adjustFor = planDates(c.plan, A).start; maps.planTouched.add(C); fns.scheduleSave("clients", C); };
async function twoDevices(pk0, plan0, ipad, mac) {
  const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", TEMPLATES_ID, TPL(pk0)); sb.seed("ft_clients", C, person(plan0));
  try {
    await sync(); ipad(sb); mac(); await settle();
    const server = brief(sb.tables.ft_clients.get(C).data.plan), pkServer = sb.tables.ft_clients.get(TEMPLATES_ID).data.packages[0].whenDone;
    await sync(); return { server, pkServer, mac: brief(maps.clients.get(C).plan) };
  } finally { done(); }
}

test("R5-2: his package switched to Renew on the iPad, then Ends on her plan from the Mac not synced since (a day paid ahead, or Sunday after 4 weeks): her plan renews as its package does, on the server and on the Mac; a Change Count from the Mac still merges with the switch", async () => {
  const P0 = { ...PKP, startedOn: day(-35), until: day(20) };   // her second 4 weeks: day -7 to day 20
  for (const end of [day(76), sundayAfter(day(22))]) {
    const r = await twoDevices(PKP, P0, (sb) => ipadPack(sb, { ...PKP, whenDone: "renew" }), () => macEnds(end));
    assert.strictEqual(r.pkServer, "renew");
    assert.deepStrictEqual([r.server.whenDone, r.server.until], ["renew", undefined], "the server: renews, no last day (Ends " + end + ")");
    assert.deepStrictEqual([r.mac.whenDone, r.mac.until], ["renew", undefined], "the Mac after its next sync: the same (Ends " + end + ")");
  }
  const k = await twoDevices(PKP, P0, (sb) => ipadPack(sb, { ...PKP, whenDone: "renew" }), () => macCount(1));
  assert.deepStrictEqual([k.server.whenDone, k.server.until, k.server.adjust], ["renew", undefined, 1], "the iPad's switch and the Mac's Change Count both stand");
});

test("R5-2, the other way: his package switched to Pause on the iPad, then Ends on her renewing plan from the Mac not synced since: her plan pauses on the last day of the stretch she is in, as its package now does", async () => {
  const R = { ...PKP, whenDone: "renew" }, R0 = { ...R, startedOn: day(-35) };
  const r = await twoDevices(R, R0, (sb) => ipadPack(sb, PKP), () => macEnds(day(76)));
  assert.strictEqual(r.pkServer, undefined, "the package pauses");
  assert.deepStrictEqual([r.server.whenDone, r.server.until, r.server.spans], [undefined, day(20), undefined], "the server: pauses on day 20, the Mac's Ends dropped with the kind it was set on");
  assert.deepStrictEqual([r.mac.whenDone, r.mac.until], [undefined, day(20)], "the Mac after its next sync: the same");
});

test("R5-3: Ends a few days into her second 4 weeks on a package that pauses (she stops early): Starts stays on her stretch, the grey line reads one week, and her sessions count against her stretch's own 8, never the used-up first 4 weeks'", () => {
  const PK = { ...PKP, id: "pp" };
  const list = [...[-27, -24, -21, -18, -14, -11, -7, -4].map((k, i) => doneOn("a" + i, day(k))), doneOn("b", day(-1)), plannedOn("c", day(2)), plannedOn("d", day(4))];
  const c = page({ ...PK, startedOn: day(-29), until: day(26) }, list, [PK]);   // her second 4 weeks began yesterday (day -1 to day 26), paid ahead to day 26
  assert.deepStrictEqual([planDates(c.plan, A).start, card()], [day(-1), "1 of 8 | 27 days left"], "before: her second 4 weeks, one session used");
  fns.endsTo("c1", "pp", day(-1), day(5));   // Ends > Select Date: she stops on day 5
  const p = maps.clients.get("c1").plan, d = planDates(p, A);
  assert.deepStrictEqual([p.until, d.start, d.end], [day(5), day(-1), day(5)], "Starts stays yesterday, Ends day 5");
  assert.strictEqual(fns.planDatesWords(p, d), "1 week.", "the grey line: her stretch alone");
  fns.render();
  assert.strictEqual(card(), "1 of 8 | 6 days left", "the card: her own 8 (v365: today counted in)");
  assert.deepStrictEqual(["b", "c", "d"].map((id) => pill(p, id)), ["1 of 8", "2 of 8", "3 of 8"], "her pills");
  stop();
});
