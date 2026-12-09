// v362's check round 2 (checks-v316/v362/findings-r2/R2.txt): each finding with a test that fails on the build before its fix (R2-10 and R2-11 were
// two test files the suite now passes). Made-up people only.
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
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const PKS = [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", carry: true }, { id: "pp", name: "Monthly 8", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }];
const pause = (s0, u, extra = {}) => ({ id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(s0), until: day(u), whenDone: "pause", ...extra });
const renew = (s0, extra = {}) => ({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(s0), whenDone: "renew", ...extra });
const row = (id) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const done = (id, n) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [row("r" + id)] });
const planned = (id, n) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(-5), completedAt: null, inPerson: true, skippedAt: null, rows: [row("r" + id)] });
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
const many = (pre, n, from) => Array.from({ length: n }, (_, k) => done(pre + k, from - (k % 3)));

test("R2-1: Starts Today (v364; + before) on a Pause Time package that has ended starts it again today: a fresh month at 0, today's session its first", async () => {
  const c = page(pause(-30, -2), [...many("o", 8, -5), planned("t", 0)]);
  await fns.startsTo("c1", "pp", BASE); fns.render();   /* ((round 3, R3-8) on the app's day; ended, so nothing is asked) */
  assert.deepStrictEqual([c.plan.startedOn, c.plan.until], [day(LO), day(LO + 27)], "(v364) its 4 weeks from today: today and the 27 days after (v365: Los Angeles's today)");
  assert.strictEqual(card(), "0 of 8 | " + (28 + LO) + " days left");   /* (v365: today counted in, from the app's day) */
  maps.trainings.set("t", done("t", 0)); fns.render(); assert.strictEqual(card(), "1 of 8 | " + (28 + LO) + " days left");
  stop();
});

test("R2-2: a Pause Time package whose last day is set closer than its length counts nothing from before it started", () => {
  page(pause(LO, 20), [done("a", -6), done("b", -4), done("c", -2)]);   /* (v365: begun on Los Angeles's today) */
  assert.strictEqual(card(), "0 of 8 | 21 days left");   /* (v365: today counted in) */
});

test("R2-4: Change Count's − + left open as a renewing package's stretch ends close: they were for the stretch now over", () => {
  const c = page(renew(-27), [done("a", -1)]); fns.countOpen("c1", tap); fns.render();
  assert.strictEqual(document.getElementById("planSteps").hidden, false);
  const Real = Date, off = 864e5; class Shift extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }
  globalThis.Date = Shift; try { fns.render(); } finally { globalThis.Date = Real; }   // a day on: the next stretch
  assert.strictEqual(document.getElementById("planSteps").hidden, true);
  void c; stop();
});

test("R2-5: a heads-up read stays read while its stretch lasts: all used, then the days come near: no second notification", () => {
  const c = page(renew(-30), Array.from({ length: 6 }, (_, k) => done("s" + k, -1))), r = fns.remindOf();
  const rn = fns.remindNow(c, r); assert.strictEqual(rn && rn.k, "s"); fns.markOthersSeen(c, [rn.mark]);
  for (const t of [done("u0", -1), done("u1", -1)]) maps.trainings.set(t.id, t);   // all 8 used: nothing due
  fns.markOthersSeen(c, []);   // he reads something else of hers (a skip): the marks pass through the live check
  assert.ok((c.seenOther || []).includes(rn.mark), JSON.stringify(c.seenOther));
  stop();
});

test("R2-6: a Pause Time package with its next month bought ahead gives no sessions heads-up (as a 10-pack renewed ahead)", () => {
  const c = page(pause(-22, 34), many("s", 6, -1));
  assert.strictEqual(fns.remindNow(c, fns.remindOf()), null);
});

test("R2-7: no Late cancel on a workout after a Pause Time package has ended: it would count nowhere", () => {
  page(pause(-30, -2), [planned("t", 0)]);
  assert.strictEqual(fns.lateOn(maps.trainings.get("t")), false);
  page(pause(-10, 18), [planned("t", 0)]); assert.strictEqual(fns.lateOn(maps.trainings.get("t")), true, "within its month: offered");
});

test("R2-9, R2-12: a month more given early (v364: Ends a length later; + before) shows this month's own days (its sessions end with it); a few more days stay in the same month, nothing dropped", () => {
  page(pause(-22, 5), [done("a", -20), done("b", -10), done("c", -1)]);
  fns.endsTo("c1", "pp", day(-22), day(33)); fns.render(); assert.strictEqual(card(), "3 of 8 | 6 days left");   /* (v365: today counted in) */
  page(pause(-10, 17, { adjust: 1, adjustFor: day(-10) }), [done("a", -9), done("b", -6), done("c", -2)]);
  assert.strictEqual(card(), "4 of 8 | 18 days left");
  fns.endsTo("c1", "pp", day(-10), day(24)); fns.render(); assert.strictEqual(card(), "4 of 8 | 25 days left");
  stop();
});

test("R2-13: carry over: the sessions carried in are used first, so her own unused ones carry on", () => {
  const ws = [...many("a", 6, -50), ...many("b", 7, -20)];   // 6 in the first stretch, 7 in the second (8 + 2 carried)
  page(renew(-58, { carry: true, carryFrom: { start: day(-58), n: 0 } }), ws);
  const ps = periodSessions(maps.clients.get("c1").plan, [...maps.trainings.values()], day(0));
  assert.deepStrictEqual([ps.carried, ps.size, ps.used], [3, 11, 0]);
});

test("R2-3, R2-8 on the real page (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v362-r2-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual(out.r3, { open: "5 of 8", plus: "6 of 8", saved: "6 of 8" }, "R2-3: Change Count's − + show the count Save will keep (the stretch before's correction kept)");
  assert.deepStrictEqual(out.r8, { left: true, right: true }, "R2-8: a long title stops 8 points short of each button");
});
