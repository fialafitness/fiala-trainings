// v362's check round 6 (checks-v316/v362/findings-r6/R6.txt): each finding with a test that fails on the build before its fix. Made-up people only.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID, periodSessions } from "../app/model.js";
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
const months = () => [-142, -114, -86, -58, -30].map((s, k) => done("m" + k, s + 3));

test("R6-1: a plan saved with Carry over before v362 (none of its months counted) carries nothing back: it counts from its stretch now, which his app writes", () => {
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-170), whenDone: "renew", carry: true }, [...months(), done("a", -1)]);
  assert.ok(card().startsWith("1 of 8 | ") && !card().includes("carried"), card());
  fns.remindPass(); assert.deepStrictEqual(c.plan.carryFrom, { start: day(-2), n: 0 });
  stop();
});

test("R6-3: Carry over turned off and on again in one stretch keeps what had carried into it", () => {
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-30), whenDone: "renew", carry: true, carryFrom: { start: day(-30), n: 0 } }, [...Array.from({ length: 6 }, (_, k) => done("p" + k, -25 + k)), done("a", -1)]);
  assert.ok(card().endsWith("· 2 carried over"), card());
  const list = [...maps.trainings.values()];
  c.plan = fns.replan(c.plan, { ...PK, carry: false }, list); c.plan = fns.replan(c.plan, { ...PK }, list); fns.render();
  assert.ok(card().startsWith("1 of 10 | ") && card().endsWith("· 2 carried over"), card());
  stop();
});

test("R6-5: the count goes on past where it was anchored (carried in there, then each stretch after it); 60 corrections kept", () => {
  const ws = [...Array.from({ length: 5 }, (_, k) => done("q" + k, -50 + k)), ...Array.from({ length: 6 }, (_, k) => done("r" + k, -25 + k))];
  const p = { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-58), whenDone: "renew", carry: true, carryFrom: { start: day(-58), n: 3 } };
  page(p, ws);
  assert.strictEqual(periodSessions(p, [...maps.trainings.values()], day(0)).carried, 8, "3 carried into the first, 5 used (the 3 first): 6 of its own carry; the second, 6 used (the 6 carried first): all 8 of its own carry");
  const c = page({ ...p, adjust: 1, adjustFor: day(-1000), adjustBy: Object.fromEntries(Array.from({ length: 70 }, (_, k) => [day(-2000 + k * 7), 1])) }); fns.keepPrev(c.plan);
  assert.strictEqual(Object.keys(c.plan.adjustBy).length, 60);
  stop();
});

test("R6-4, R6-6: carryFrom merges on its own (not with a Change Count); the price box has no digits-only pattern its commas would break", () => {
  const sync = fs.readFileSync(new URL("../app/sync.js", import.meta.url), "utf8"), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const g = sync.match(/\[([^\]]*"adjustBy"[^\]]*)\]\.includes\(f\)/); assert.ok(g && !g[1].includes("carryFrom"), g && g[1]);
  assert.ok(!/id="pkPrice"[^>]*pattern=/.test(html));
});
