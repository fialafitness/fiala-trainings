// v362's check round 8 (checks-v316/v362/findings-r8/R8.txt): each finding with a test that fails on the build before its fix. Made-up people only.
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const PK = { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", carry: true };
const done = (id, n) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
function page(plan, list = []) {
  stop(); app.reset(); fns.setPreview(false); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...PK }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;

test("R8-1: Carry over off and on again in one stretch gives back what had carried in then, the size changed meanwhile or Sessions included off and on", () => {
  const plan = { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-30), whenDone: "renew", carry: true, carryFrom: { start: day(-30), n: 0 } }, ws = [...Array.from({ length: 6 }, (_, k) => done("p" + k, -25 + k)), done("a", -1)];
  let c = page(plan, ws); const list = [...maps.trainings.values()];
  assert.ok(card().startsWith("1 of 10 | ") && card().endsWith("· 2 carried over"), card());
  c.plan = fns.replan(c.plan, { ...PK, carry: false, size: 10 }, list); c.plan = fns.replan(c.plan, { ...PK, size: 10 }, list); fns.render();
  assert.ok(card().startsWith("1 of 12 | ") && card().endsWith("· 2 carried over"), card());
  c = page(plan, ws);
  c.plan = fns.replan(c.plan, { ...PK, carry: false, size: null }, list); c.plan = fns.replan(c.plan, { ...PK }, list); fns.render();
  assert.ok(card().startsWith("1 of 10 | ") && card().endsWith("· 2 carried over"), card());
  stop();
});

test("R8-2: a Time package's days heads-up is dated from the start of the day it became due, never before its stretch", () => {
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-26), whenDone: "renew" });   // 2 days left
  const rn = fns.remindNow(c, fns.remindOf());
  assert.strictEqual(rn && rn.k, "d"); assert.strictEqual(rn.at, Date.parse(day(-1) + "T00:00:00"));
  const s = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-2), whenDone: "renew", length: 1, unit: "weeks" }), r2 = fns.remindNow(s, { on: true, to: "coach", sessions: 2, days: 10 });
  assert.ok(r2 && r2.at >= Date.parse(day(-2) + "T00:00:00"), JSON.stringify(r2));
  stop();
});
