// v364's check round 6 (checks-v316/v364/findings-r6/R6.txt): each finding with a test that fails on the build before its fix. Made-up people only.
// - R6-1: his Renew <-> Pause edit of a package on one device and, on his other device not synced since, a Starts or an Ends that lays her stretch
//   anew (round 5's R5-3: a few days into a later stretch of a package that pauses): her plan kept the OLD kind while the package had the new one,
//   in both orders (a moved first day took the whole plan before round 5's rule for the switch was asked): the switch now beats a moved first day;
// - R6-2: VoiceOver heard "Pick a day" for both Starts' and Ends' days: the sheet is named by its title, as every other sheet of the app.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { laToday, daysLater } from "../app/util.js";
import { TEMPLATES_ID, planDates, endPlan, startPlan } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const A = [fns.today(), laToday()].sort()[1];
const day = (n) => daysLater(A, n);
// two of his devices (merge-fields.test.js's harness): the iPad's save lands first; the Mac, not synced since, then saves its own change
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "4b8e2f1a-1111-4c3d-9e5f-6a7b8c9d0e1f";
const coach = (sb) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, templateDraft: null, offline: false, offlineEntry: null }); };
const sync = async () => { await fns.syncDownNow(); await settle(); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" } }); app.reset(); localStorage.clear(); };
let n = 0; const bump = (s) => { s.updated_at = "2026-11-24T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const onIpad = (sb, table, id, change) => { const s = sb.tables[table].get(id); change(s.data); bump(s); };
const PKP = { id: "p2", name: "4-Week Program", kind: "monthly", size: 8, inPerson: true };   // pauses (pkRead writes only "renew")
const PKR = { ...PKP, whenDone: "renew" };
const TPL = (pk) => ({ id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 3, builtinsAdopted: 1, folders: [], packages: [pk] });
const person = (plan) => ({ id: C, name: "Jane Sample", unit: "lb", email: "jane@x.com", phone: "3105550142", notes: { log: [] }, plan });
const brief = (p) => p && { startedOn: p.startedOn, whenDone: p.whenDone, until: p.until };
// the iPad's saves (its own handlers' results, landed on the server)
const ipadPack = (sb, next) => { onIpad(sb, "ft_clients", C, (d) => { d.plan = fns.replan(d.plan, next, []); }); onIpad(sb, "ft_clients", TEMPLATES_ID, (d) => { d.packages = d.packages.map((p) => (p.id === next.id ? next : p)); }); };   // Settings > Packages > the package > When it's done > check
const ipadEnds = (sb, end) => onIpad(sb, "ft_clients", C, (d) => { d.plan = endPlan(d.plan, A, end); });
const ipadStarts = (sb, s) => onIpad(sb, "ft_clients", C, (d) => { d.plan = startPlan(d.plan, s); });
// the Mac's own changes, as main.js makes them
const macPack = (next) => { const tc = maps.clients.get(TEMPLATES_ID); tc.packages = tc.packages.map((x) => (x.id === next.id ? next : x)); for (const c of maps.clients.values()) { if (!c.plan || c.plan.id !== next.id || c.id === TEMPLATES_ID) continue; c.plan = fns.replan(c.plan, next, []); maps.planTouched.add(c.id); fns.scheduleSave("clients", c.id); } maps.planTouched.add(TEMPLATES_ID); fns.scheduleSave("clients", TEMPLATES_ID); };   // pkSave: the package, then each client on it
const macEnds = (end) => { const c = maps.clients.get(C); fns.endsTo(C, c.plan.id, planDates(c.plan, A).start, end); };   // Plan & Access > Ends > a day
const macStarts = (s) => { const c = maps.clients.get(C); c.plan = startPlan(c.plan, s); maps.planTouched.add(C); fns.scheduleSave("clients", C); };   // Plan & Access > Starts > a day > Start Over (startsTo, once asked)
async function twoDevices(pk0, plan0, ipad, mac) {
  const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", TEMPLATES_ID, TPL(pk0)); sb.seed("ft_clients", C, person(plan0));
  try {
    await sync(); ipad(sb); mac(); await settle();
    const server = brief(sb.tables.ft_clients.get(C).data.plan), pk = sb.tables.ft_clients.get(TEMPLATES_ID).data.packages[0].whenDone;
    await sync(); return { server, pk, mac: brief(maps.clients.get(C).plan) };
  } finally { done(); }
}
const P0 = { ...PKP, startedOn: day(-29), until: day(26) };   // her second 4 weeks began yesterday (day -1 to day 26), paid ahead to day 26
const R0 = { ...PKR, startedOn: day(-29) };

test("R6-1: the package switched to Renew on one device, an Ends that lays her stretch anew (day 5, a few days into her second 4 weeks) or a Starts on the other not synced since, in either order: her plan renews as its package does, from her first day, on the server and on the Mac", async () => {
  const cases = [
    ["iPad: package -> Renew, then Mac: Ends day 5", (sb) => ipadPack(sb, PKR), () => macEnds(day(5))],
    ["iPad: Ends day 5, then Mac: package -> Renew", (sb) => ipadEnds(sb, day(5)), () => macPack(PKR)],
    ["iPad: package -> Renew, then Mac: Starts day 2", (sb) => ipadPack(sb, PKR), () => macStarts(day(2))],
    ["iPad: Starts day 2, then Mac: package -> Renew", (sb) => ipadStarts(sb, day(2)), () => macPack(PKR)],
  ];
  for (const [name, ipad, mac] of cases) {
    const r = await twoDevices(PKP, P0, ipad, mac);
    assert.strictEqual(r.pk, "renew", name + ": the package");
    assert.deepStrictEqual(r.server, { startedOn: day(-29), whenDone: "renew", until: undefined }, name + ": the server");
    assert.deepStrictEqual(r.mac, { startedOn: day(-29), whenDone: "renew", until: undefined }, name + ": the Mac after its next sync");
  }
});

test("R6-1, the other way: a renewing package switched to Pause on one device, a Starts on the other not synced since (day 2, or day 33, after the iPad's last day), in either order: her plan pauses on the last day of the stretch she is in, as its package does", async () => {
  const cases = [
    ["iPad: package -> Pause, then Mac: Starts day 2", (sb) => ipadPack(sb, PKP), () => macStarts(day(2))],
    ["iPad: package -> Pause, then Mac: Starts day 33", (sb) => ipadPack(sb, PKP), () => macStarts(day(33))],
    ["iPad: Starts day 33, then Mac: package -> Pause", (sb) => ipadStarts(sb, day(33)), () => macPack(PKP)],
  ];
  for (const [name, ipad, mac] of cases) {
    const r = await twoDevices(PKR, R0, ipad, mac);
    assert.strictEqual(r.pk, undefined, name + ": the package pauses");
    assert.deepStrictEqual(r.server, { startedOn: day(-29), whenDone: undefined, until: day(26) }, name + ": the server");
    assert.deepStrictEqual(r.mac, { startedOn: day(-29), whenDone: undefined, until: day(26) }, name + ": the Mac after its next sync");
  }
});

test("R6-1, unchanged beside it: an Ends that keeps her stretch (day 20) still gives way to the other device's switch to Renew, and a Starts with no switch on either device still stands", async () => {
  const r = await twoDevices(PKP, P0, (sb) => ipadPack(sb, PKR), () => macEnds(day(20)));
  assert.deepStrictEqual(r.server, { startedOn: day(-29), whenDone: "renew", until: undefined }, "round 5's R5-2");
  const s = await twoDevices(PKP, P0, (sb) => ipadEnds(sb, day(20)), () => macStarts(day(2)));
  assert.deepStrictEqual(s.server.startedOn, day(2), "the Mac's Starts: a plan started again stands whole");
});

test("R6-2: VoiceOver names Starts' and Ends' days by their title; a picker given no title is still \"Pick a day\" (headless Chrome's accessibility tree)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r6-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual({ ends: out.ends, starts: out.starts, plain: out.plain }, { ends: ["Ends"], starts: ["Starts"], plain: ["Pick a day"] });
});
