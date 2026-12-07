// v362's check round 7 (checks-v316/v362/findings-r7/R7.txt): each finding with a test that fails on the build before its fix, and (R7-3) round 6's
// parts no test caught. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID, nextPlan } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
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
const shift = (days, fn) => { const Real = Date, off = days * 864e5; class S extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } globalThis.Date = S; try { return fn(); } finally { globalThis.Date = Real; } };

test("R7-1: Carry over turned off, then on again a month or more later, carries nothing from the months it was off", () => {
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-170), whenDone: "renew", carry: true, carryFrom: { start: day(-170), n: 0 } }, [-142, -114, -86, -58, -30].map((s, k) => done("m" + k, s + 3)).concat(done("a", -1)));
  const list = [...maps.trainings.values()];
  shift(-60, () => { c.plan = fns.replan(c.plan, { ...PK, carry: false }, list); });   // off two months ago
  c.plan = fns.replan(c.plan, { ...PK }, list); fns.render();                         // on again today
  assert.ok(card().startsWith("1 of 8 | ") && !card().includes("carried"), card());
  stop();
});

test("R7-2, R7-3 (c): a plan on a package that renews and carries starts its count on its first day; one that pauses carries nothing", () => {
  assert.deepStrictEqual(nextPlan(null, { ...PK }, [], "2026-12-06").carryFrom, { start: "2026-12-06", n: 0 });
  assert.strictEqual(nextPlan(null, { ...PK, whenDone: "pause" }, [], "2026-12-06").carryFrom, undefined);
});

test("R7-3 (a), (b): the price pill holds $120,000 at the largest Text Size; Progress counts a Time package on the card's day, west of Los Angeles late at night too", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v362-r7-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error); assert.strictEqual(out.price, true);
  const day7 = execFileSync(process.execPath, [path.join(here, "v362-r7-day.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, TZ: "Pacific/Honolulu" } }).trim().split("\n").pop();
  assert.strictEqual(day7, "This package: 0 of 8 | card 0 of 8");
});
