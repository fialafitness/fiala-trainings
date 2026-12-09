// v362's check round 4 (checks-v316/v362/findings-r4/R4.txt): each finding fixed with a test that fails on the build before its fix. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID, periodSessions } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const PKS = [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", carry: true }, { id: "pp", name: "Monthly 8", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }];
const done = (id, n) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
function page(plan, list = []) {
  stop(); app.reset(); fns.setPreview(false); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(PKS)) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;
const at0 = (shift, fn) => { const Real = Date, off = shift * 864e5; class Shift extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } globalThis.Date = Shift; try { return fn(); } finally { globalThis.Date = Real; } };

test("R4-8: Change Count saved in three stretches keeps each one's correction: the carry over reads them all (the first's was dropped)", () => {
  const ws = [...Array.from({ length: 6 }, (_, k) => done("a" + k, -50 + k)), ...Array.from({ length: 6 }, (_, k) => done("b" + k, -20 + k))];
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-58), whenDone: "renew", carry: true, carryFrom: { start: day(-58), n: 0 } }, ws), p = c.plan;
  const save = (n) => { fns.keepPrev(p); p.adjust = n; p.adjustFor = fns.stretchNow(p); };   // planSave's own steps (merge-fields.test.js holds its line)
  at0(-50, () => save(2)); at0(-20, () => save(0)); save(0);
  assert.strictEqual(periodSessions(p, [...maps.trainings.values()], day(0)).carried, 2, "the first: 6 + 2 = all 8 used, none carried; the second: 6 used, 2 carried");
  stop();
});

test("R4-7 (a): Pause -> Renew on her package keeps the stretch she is in (her second), its sessions and its Change Count", () => {
  const c = page({ id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-40), until: day(16), whenDone: "pause", adjust: 1, adjustFor: day(-11) }, [done("x", -30), done("a", -8), done("b", -5), done("c", -2)]);
  assert.strictEqual(card(), "4 of 8 | 17 days left");   /* (v365: today counted in) */
  c.plan = fns.replan(c.plan, { ...PKS[1], whenDone: "renew" }, [...maps.trainings.values()]); fns.render();
  assert.ok(/^4 of 8 \| /.test(card()), card());
  stop();
});

test("R4-1, R4-7 (b): her Virtual pill keeps its words whole on 375-402 phones at a larger Text Size, and stays inside its cell on 320 (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v362-r4-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual(out.r1, { w375: { whole: true, inside: true }, w320: { inside: true } });
});
