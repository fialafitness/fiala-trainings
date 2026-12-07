// v361's check round 4 (Time Away): each finding with a test that fails on the build before its fix (checks-v316/v361/findings-r4/R4.txt;
// R4-5, the auto-finish test's reading of sync.js's lists, is fixed in that test). Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { validateBackup, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const PK = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true };
const plan10 = (extra = {}) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4, ...extra });
const row = (id, extra = {}) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const C = "5a1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", W1 = "7c2a1b3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d", W2 = "9d3b2c4e-5f6a-4b7c-8d8e-9f0a1b2c3d4e";
const wkS = (id, date, extra = {}) => ({ id, clientId: C, title: "Legs", date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r" + id.slice(0, 4))], ...extra });
async function cloud(plan, workouts) {                                 // the Mac (this app) and the server; the server's seeds stand in for his iPad
  const sb = makeSupabase(); stop(); fns.closeAway(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  sb.seed("ft_clients", TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 999, builtinsAdopted: true, packages: [PK] });
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan });
  for (const w of workouts) sb.seed("ft_trainings", w.id, w, { client_id: C });
  await fns.syncDownNow(); await settle();
  return sb;
}
const onServer = (sb, id) => { const d = sb.tables.ft_trainings.get(id).data; return [!!d.inPerson, d.awayOff === true]; };

test("R4-1: a backup's awayOff must be true or nothing, and In person a yes or no whatever awayOff is", () => {
  const C1 = "11111111-1111-4111-8111-111111111111", T1 = "22222222-2222-4222-8222-222222222222";
  const file = (t) => ({ app: "fiala-trainings", clients: { [C1]: { id: C1, name: "Jane" } }, trainings: { [T1]: { id: T1, clientId: C1, title: "Legs", date: "2026-12-01", rows: [], ...t } } });
  const ok = (d) => { try { validateBackup(d); return true; } catch (_) { return false; } };
  assert.deepStrictEqual([ok(file({ awayOff: true })), ok(file({ inPerson: true })), ok(file({}))], [true, true, true]);
  assert.deepStrictEqual([ok(file({ awayOff: "yes" })), ok(file({ awayOff: 1 })), ok(file({ inPerson: "yes", awayOff: "x" })), ok(file({ inPerson: "yes" }))], [false, false, false, false]);
});

test("R4-2: his iPad's Time Away is never undone by the Mac's sync: not while her record waits to send on the Mac, nor when its workouts land a sync before its plan", async () => {
  let sb = await cloud(plan10(), [wkS(W1, day(2), { inPerson: true }), wkS(W2, day(5), { inPerson: true })]);
  const c = maps.clients.get(C); c.phone = "+1 555 0101"; fns.scheduleSave("clients", C);   // the Mac: her card edited, its save still waiting
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: plan10({ away: [{ from: day(0) }] }) });   // the iPad: Time Away, her plan ...
  for (const id of [W1, W2]) { const d = sb.tables.ft_trainings.get(id).data; delete d.inPerson; sb.seed("ft_trainings", id, { ...d, awayOff: true }, { client_id: C }); }   // ... and her workouts, off and marked
  await fns.syncDownNow(); await settle();
  assert.deepStrictEqual([onServer(sb, W1), onServer(sb, W2), (sb.tables.ft_clients.get(C).data.plan.away || []).length], [[false, true], [false, true], 1], "M1: off and marked, her time away kept");
  sb = await cloud(plan10(), [wkS(W1, day(2), { inPerson: true })]);
  { const d = sb.tables.ft_trainings.get(W1).data; delete d.inPerson; sb.seed("ft_trainings", W1, { ...d, awayOff: true }, { client_id: C }); }   // the iPad's workout save lands first ...
  await fns.syncDownNow(); await settle();
  assert.deepStrictEqual(onServer(sb, W1), [false, true], "M2: the first sync that sees the mark waits");
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: plan10({ away: [{ from: day(0) }] }) });   // ... its plan's save after
  await fns.syncDownNow(); await settle();
  assert.deepStrictEqual(onServer(sb, W1), [false, true], "then her time away holds it");
  stop();
});

test("R4-3: his tap on a workout's In person on a device that had not seen the time away's mark still takes the mark off: End never overrules it", async () => {
  const sb = await cloud(plan10({ away: [{ from: day(0) }] }), [wkS(W1, day(3), { inPerson: true })]);
  { const d = sb.tables.ft_trainings.get(W1).data; delete d.inPerson; sb.seed("ft_trainings", W1, { ...d, awayOff: true }, { client_id: C }); }   // the iPad's mark, saved; this device not synced since
  fns.inPersonTap(maps.trainings.get(W1));   // here In person was on: his tap, off (on her own)
  await settle();
  assert.deepStrictEqual(onServer(sb, W1), [false, false], "his tap's save takes the mark off too");
  await fns.syncDownNow(); await settle();
  fns.planMenuItems(maps.clients.get(C)).find((it) => it.label === "End Time Away").onPick(tap); await settle();
  assert.deepStrictEqual(onServer(sb, W1), [false, false], "End leaves it on her own");
  stop();
});

test("R4-4: an empty workout made while she is away and set In person by his tap stays In person when he fills it from a template onto a day away", () => {
  stop(); fns.closeAway(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [PK] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: plan10({ away: [{ from: day(0) }] }) });
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  const e = fns.addTraining("c1", null, day(0), true);   // + while she is away: off
  fns.inPersonTap(maps.trainings.get(e));   // she comes in today after all: his tap, In person
  fns.useWeek([{ id: "A", title: "Workout A", rows: [row("xa")] }], "c1", day(0), e);
  assert.deepStrictEqual([!!maps.trainings.get(e).inPerson, maps.trainings.get(e).awayOff], [true, undefined]);
  stop();
});
