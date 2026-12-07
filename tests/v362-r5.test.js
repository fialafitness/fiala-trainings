// v362's check round 5 (checks-v316/v362/findings-r5/R5.txt): each finding with a test that fails on the build before its fix. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const PK = { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" };
const done = (id, n) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
function page(plan, list = []) {
  stop(); app.reset(); fns.setPreview(false); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...PK }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;
const edit = (c, pk) => { c.plan = fns.replan(c.plan, pk, [...maps.trainings.values()]); fns.render(); };

test("R5-3: Carry over turned on for a package she has been on for months, or its size changed, goes on from where the count stands: nothing before it counts again", () => {
  const months = [-142, -114, -86, -58, -30].map((s, k) => done("m" + k, s + 3));   // one session in each of the five stretches before this one
  let c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-170), whenDone: "renew" }, [...months, done("a", -1)]);
  assert.ok(card().startsWith("1 of 8 | "), card());
  edit(c, { ...PK, carry: true }); assert.ok(card().startsWith("1 of 8 | ") && !card().includes("carried"), card());
  c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-30), whenDone: "renew", carry: true, carryFrom: { start: day(-30), n: 0 } }, [...Array.from({ length: 6 }, (_, k) => done("p" + k, -25 + k)), done("a", -1)]);   // her first month: 6 of 8 used
  assert.ok(card().startsWith("1 of 10 | ") && card().endsWith("· 2 carried over"), card());
  edit(c, { ...PK, carry: true, size: 10 }); assert.ok(card().startsWith("1 of 12 | ") && card().endsWith("· 2 carried over"), card());
  stop();
});

test("R5-2: a Change Count of 0 keeps no entry, so 24 or more corrections never push out the ones that count", () => {
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-58), whenDone: "renew", carry: true, adjust: 0, adjustFor: day(-58) });
  fns.keepPrev(c.plan); assert.ok(!c.plan.adjustBy || !Object.prototype.hasOwnProperty.call(c.plan.adjustBy, day(-58)), JSON.stringify(c.plan.adjustBy));
  stop();
});

test("R5-1: the price box grows with its commas (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v362-r5-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error); assert.deepStrictEqual(out.r1, { fits12k: true, fits120k: true });
});
