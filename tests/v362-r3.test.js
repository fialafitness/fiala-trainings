// v362's check round 3 (checks-v316/v362/findings-r3/R3.txt): each finding with a test that fails on the build before its fix, and (R3-3) the parts of
// round 2's fixes no test caught. Made-up people only.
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
const LO = Math.round((Date.parse(laToday() + "T12:00:00") - Date.parse(BASE + "T12:00:00")) / 864e5);   // (v365) a start made today is Los Angeles's day: east of it before its midnight, the app's day (BASE) less one; else 0
const at = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const PKS = [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", carry: true }, { id: "pp", name: "Monthly 8", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }, { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }];
const row = (id) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const done = (id, n, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [row("r" + id)], ...extra });
function page(plan, list = []) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(PKS)) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;

test("R3-1: carry over from a package's 4th stretch on: 6 used every month carries 2, 4, 6, then 8 (the carried-in ones used first, worked from its first stretch)", () => {
  const ws = []; for (const s of [-110, -82, -54, -26]) for (let k = 0; k < 6; k++) ws.push(done("s" + s + "_" + k, s + k));   // six in each of the four stretches before this one
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-114), whenDone: "renew", carry: true, carryFrom: { start: day(-114), n: 0 } }, ws);
  assert.strictEqual(periodSessions(c.plan, [...maps.trainings.values()], day(0)).carried, 8);
  stop();
});

test("R3-6: a few days' grace through Ends (v364; the Active until box before) the day after a Pause month ended keeps her month; a month's worth starts a fresh one; Starts Today a fresh one from today", async () => {
  const plan = { id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-29), until: day(-1), whenDone: "pause" }, ws = Array.from({ length: 6 }, (_, k) => done("s" + k, -10 + k));
  let c = page(plan, ws); fns.endsTo("c1", "pp", day(-29), day(6));
  assert.deepStrictEqual([c.plan.startedOn, c.plan.until, card()], [day(-29), day(6), "6 of 8 | 7 days left"]);
  c = page(plan, ws); fns.endsTo("c1", "pp", day(-29), day(28));
  assert.deepStrictEqual([c.plan.until, card()], [day(28), "0 of 8 | 29 days left"], "a month's worth: a stretch of its own, from the day after her month ended (R3-3 (a))");
  c = page(plan, ws); await fns.startsTo("c1", "pp", BASE);
  assert.deepStrictEqual([c.plan.startedOn, c.plan.until, card()], [day(LO), day(LO + 27), "0 of 8 | " + (28 + LO) + " days left"], "(and R2-1 through Starts: nothing asked, it had ended; v365: Los Angeles's today)");
  stop();
});

test("R3-2: Renew <-> Pause on her package keeps the stretch she is in: its sessions and its Change Count", () => {
  const c = page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-40), whenDone: "renew", adjust: 1, adjustFor: day(-12) }, [done("a", -10), done("b", -5), done("c", -2)]);
  assert.strictEqual(card(), "4 of 8 | 16 days left");
  c.plan = fns.replan(c.plan, { ...PKS[0], whenDone: "pause" }, [...maps.trainings.values()]); fns.render();
  assert.ok(/^4 of 8 \| /.test(card()), card());
  stop();
});

test("R3-3 (c), (e): a 10-pack's heads-up read stays read once all are used; a Late cancel on the next month's first day leaves this month's count", () => {
  const c = page({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 8 }), rn = fns.remindNow(c, fns.remindOf());
  fns.markOthersSeen(c, [rn.mark]); c.plan = { ...c.plan, adjust: 10 }; fns.markOthersSeen(c, []);
  assert.ok((c.seenOther || []).includes(rn.mark), JSON.stringify(c.seenOther));
  page({ id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-22), until: day(33), whenDone: "pause" }, [done("a", -20), done("b", -10), done("c", -1), done("L", 6, { completedAt: null, skippedAt: at(0), lateCancel: at(0), skipReason: "Sick" })]);
  assert.strictEqual(card(), "3 of 8 | 6 days left");   /* (v364: a stretch is one length: 4 weeks from day -22 end on day 5, the next begins on day 6; v365: today counted in) */
  stop();
});

test("R3-3 (b), (d), R3-7 on the real page (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v362-r3-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.strictEqual(out.solo, true, "(b) the swipe's copy of the Packages page's bar has the round +");
  assert.deepStrictEqual(out.save, { adjust: 0 }, "(d) Change Count saved after its stretch ended writes nothing");
  assert.deepStrictEqual(out.r7, { fits: true }, "R3-7: her Virtual pill stays inside its cell on a 320-point phone");
});
