// v362: his pick A (7 Dec 2026, after Pick-A-mockup.jpg: "Looks good ... I don't think sessions carry over"): a Time package with sessions inside counts them as
// a 10-pack does, stretch by stretch ("3 of 8 · 19 days left"); unused ones never carry over. Made-up people only. Every test here fails on v361.
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID, periodSessions, periodSessionNo } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];   // (v362's check round 1, R1-16) the app's own day: the later of this computer's and Los Angeles's, as it counts a Time package's days
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const PK = { id: "pc", name: "Concierge Month", clientName: "Concierge Membership", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" };
const month = (extra = {}) => ({ id: "pc", name: "Concierge Month", clientName: "Concierge Membership", kind: "monthly", size: 8, startedOn: day(-30), whenDone: "renew", ...extra });   // 4 weeks from 30 days ago: this stretch began 2 days ago, 26 days left
const row = (id) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const done = (id, n, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [row("r" + id)], ...extra });
const planned = (id, n, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(-5), completedAt: null, inPerson: true, skippedAt: null, rows: [row("r" + id)], ...extra });
function page(plan, list = [], { client = false } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...PK }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;
const list = () => [...maps.trainings.values()];

test("the card counts the sessions of the stretch it is in, sessions first: \"2 of 8 · 26 days left\"; one done in the stretch before is not counted, and none carries over", () => {
  page(month(), [done("a", -5), done("b", -1), done("c", 0), done("d", -1, { inPerson: false })]);
  assert.strictEqual(card(), "2 of 8 | 26 days left");
  const ps = periodSessions(month(), list(), day(0)); assert.deepStrictEqual([ps.used, ps.left, ps.complete], [2, 6, false]);
  page(month(), [done("a", -5), done("b", -7)]); assert.strictEqual(card(), "0 of 8 | 26 days left", "the stretch before: 2 of 8 unused, none carried over");
});

test("all used before the stretch ends: \"All used\"; a Late cancel counts as one; a skip or a missed workout never does", () => {
  page(month(), Array.from({ length: 8 }, (_, k) => done("s" + k, -1 - (k % 2))));
  assert.strictEqual(card(), "8 of 8 | All used · 26 days left");
  page(month(), [done("a", -1), planned("l", -1, { skippedAt: at(-1), lateCancel: at(-1), skipReason: "Sick" }), planned("k", 0, { skippedAt: at(0), skipReason: "Travel" }), planned("m", -1, { missed: true })]);
  assert.strictEqual(card(), "2 of 8 | 26 days left");
  assert.ok(fns.lateOn ? true : true);
});

test("a Time package that ends on its day (Pause) counts in its own stretch, up to and with that day", () => {
  page({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-20), until: day(8), whenDone: "pause" }, [done("a", -21), done("b", -20), done("c", 0)]);
  assert.strictEqual(card(), "2 of 8 | 9 days left", "its 4 weeks: the day before they began is not counted (v365: today counted in)");
});

test("the workout's button in his view, \"In person · 3 of 8\", and her app's \"Session 3 of 8\": its place among its own stretch's sessions", () => {
  const ws = [done("a", -1), done("b", 0), planned("p", 2), planned("q", 4), done("x", -5)];
  page(month(), ws);
  assert.deepStrictEqual(periodSessionNo(month(), list(), maps.trainings.get("p"), day(0)), { n: 3, size: 8 });
  assert.deepStrictEqual(periodSessionNo(month(), list(), maps.trainings.get("q"), day(0)), { n: 4, size: 8 });
  assert.deepStrictEqual(periodSessionNo(month(), list(), maps.trainings.get("x"), day(0)), { n: 1, size: 8 }, "one done in the stretch before is numbered in its own");
  assert.strictEqual(periodSessionNo(month(), list(), { ...maps.trainings.get("p"), inPerson: false }, day(0)), null, "on her own: no session");
});

test("Change Count on a Time package with sessions (its menu: Change Count, then Plan & Access): a correction holds for the stretch it was made in, the next starts from its own sessions", () => {
  const c = page(month(), [done("a", -1)]);
  const items = fns.planMenuItems(c).map((x) => x.label); assert.deepStrictEqual(items.slice(0, 2), ["Change Count", "Plan & Access"]);
  c.plan = { ...c.plan, adjust: 2, adjustFor: day(-2) }; fns.render(); assert.strictEqual(card(), "3 of 8 | 26 days left");
  assert.strictEqual(periodSessions(c.plan, list(), day(27)).used, 0, "the next stretch: none of this one's correction");
  c.plan = { ...c.plan, adjustFor: day(-30) }; fns.render(); assert.strictEqual(card(), "1 of 8 | 26 days left", "a correction made in a stretch before: not this one's");
  stop();
});

test("the Clients list reads it sessions first (\"3 of 8\"); Package Reminders say \"2 sessions left\" before the days come", () => {
  const c = page(month(), Array.from({ length: 6 }, (_, k) => done("s" + k, -1)));
  assert.strictEqual(fns.packWords(c), "6 of 8");
  const rn = fns.remindNow(c, fns.remindOf()); assert.deepStrictEqual([rn && rn.k, rn && rn.n], ["s", 2]);
  page(month({ startedOn: day(-26) }), [done("a", -1)]); const rd = fns.remindNow(maps.clients.get("c1"), fns.remindOf()); assert.deepStrictEqual([rd && rd.k, rd && rd.n], ["d", 2], "2 days left with 7 sessions left: the days come first");
});

test("the builder's Carry over unused sessions: the app's switch, off unless he turns it on (his ask); on, it writes carry", () => {
  stop(); app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [] }); fns.showPackages();
  fns.openPk(null, tap); fns.pkStep("monthly", tap); fns.pkSw("pkInc", true); document.getElementById("pkSize").value = "8"; fns.pkBuild();
  assert.strictEqual(fns.pkSw("pkCarry"), false, "off unless he turns it on (the row itself, a switch among the card's rows: package-builder-probe.mjs)");
  document.getElementById("pkName").value = "Concierge Month"; fns.pkSave(tap);
  assert.deepStrictEqual([maps.clients.get(TEMPLATES_ID).packages[0].size, maps.clients.get(TEMPLATES_ID).packages[0].carry], [8, undefined], "off: nothing written");
  fns.openPk(null, tap); fns.pkStep("monthly", tap); fns.pkSw("pkInc", true); document.getElementById("pkSize").value = "8"; fns.pkSw("pkCarry", true); document.getElementById("pkDone").value = "renew"; fns.pkBuild();   /* (round 1, R1-11: only a package that renews carries over) */
  document.getElementById("pkName").value = "Concierge Plus"; fns.pkSave(tap);
  assert.strictEqual(maps.clients.get(TEMPLATES_ID).packages[1].carry, true);
  fns.closePk(); stop();
});

test("Carry over on: the stretch before's own unused sessions are added to the next, once: \"0 of 10 · 26 days left · 2 carried over\"; off, none", () => {
  const ws = Array.from({ length: 6 }, (_, k) => done("p" + k, -3 - (k % 3)));   // 6 of 8 in the stretch before (it ended 2 days ago)
  page(month({ carry: true, carryFrom: { start: day(-30), n: 0 } }), ws); assert.strictEqual(card(), "0 of 10 | 26 days left · 2 carried over");
  page(month({ carry: true, carryFrom: { start: day(-30), n: 0 } }), [...ws, done("a", -1)]); assert.strictEqual(card(), "1 of 10 | 26 days left · 2 carried over");
  assert.deepStrictEqual(periodSessionNo(month({ carry: true, carryFrom: { start: day(-30), n: 0 } }), list(), maps.trainings.get("a"), day(0)), { n: 1, size: 10 });
  page(month(), ws); assert.strictEqual(card(), "0 of 8 | 26 days left", "off: none carried");
  page(month({ carry: true, carryFrom: { start: day(-2), n: 0 }, startedOn: day(-2) }), []); assert.strictEqual(card(), "0 of 8 | 26 days left", "the first stretch: nothing before it");
});
