// v364's check round 1 (checks-v316/v364/findings-r1/R1a.txt, R1b.txt): each finding with a test that fails on the build before its fix. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday, daysLater } from "../app/util.js";
import { TEMPLATES_ID, planPeriod, planDates, startPlan, endPlan, sundayAfter } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];
const day = (n) => daysLater(BASE, n);
const LO = Math.round((Date.parse(laToday() + "T12:00:00") - Date.parse(BASE + "T12:00:00")) / 864e5);   // (v365) a start made today is Los Angeles's day: east of it before its midnight, the app's day (BASE) less one; else 0
const at = (n) => new Date(day(n) + "T12:00:00").toISOString();
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const PKS = [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }, { id: "pp", name: "Monthly 8", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }];
const done = (id, n) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
function page(plan, list = [], packages = PKS) {
  stop(); app.reset(); fns.setPreview(false); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(packages)) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;
const R = (startedOn, extra = {}) => ({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, whenDone: "renew", startedOn, ...extra });

test("R1a-1: a renewing package set up ahead of its first day with an Ends shows its days before it starts, never an Ends the day before its Starts; his edit to Pause then ends it on that day", () => {
  const p = endPlan(startPlan(R(day(-30)), day(8)), day(0), day(40));
  assert.deepStrictEqual(p.spans, [{ start: day(8), end: day(40) }]);
  assert.deepStrictEqual(planDates(p, day(0)), { start: day(8), end: day(40), natural: day(35), renew: true });
  const per = planPeriod(p, day(0)); assert.deepStrictEqual([per.start, per.end, per.left], [day(8), day(41), 41], "the card counts to the day after its last");
  const toPause = fns.replan(p, { ...PKS[0], whenDone: "pause" }, []);
  assert.deepStrictEqual([toPause.startedOn, toPause.until], [day(8), day(40)], "Pause: her last day is the one he set, never the day before she starts");
});

test("R1a-2: on a renewing package an Ends half a length or more past its length is the stretch's last day, one stretch (its sessions once); Sunday after 1 week on a 1-week package started midweek lands on the Sunday", () => {
  const p = endPlan(R(day(-1)), day(0), day(40));
  assert.deepStrictEqual(planDates(p, day(0)).end, day(40));
  assert.deepStrictEqual([planPeriod(p, day(30)).start, planPeriod(p, day(30)).end, planPeriod(p, day(41)).start], [day(-1), day(41), day(41)]);
  for (let k = 0; k < 7; k++) {
    const s = day(-k), w = { id: "w", name: "Weekly", kind: "monthly", size: 2, whenDone: "renew", length: 1, unit: "weeks", startedOn: s }, d = planDates(w, day(0)), sun = sundayAfter(d.natural);
    assert.strictEqual(planDates(endPlan(w, day(0), sun), day(0)).end, sun, "started " + s + ": Ends on " + sun);
  }
});

test("R1a-3: a monthly renewing package that started on the 31st: each stretch's own last day is its length's, so no stretch reads as changed and After 1 month puts back what Select Date set", () => {
  const p = { id: "m", name: "Monthly", kind: "monthly", whenDone: "renew", length: 1, unit: "months", startedOn: "2026-10-31" };
  assert.deepStrictEqual(planDates(p, "2026-12-08"), { start: "2026-11-30", end: "2026-12-30", natural: "2026-12-30", renew: true });
  assert.strictEqual(fns.planDatesWords(p, planDates(p, "2026-12-08")), "Then it renews every month, starting Thu, Dec 31.".replace("Thu, Dec 31", new Date("2026-12-31T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(new Date().getFullYear() === 2026 ? {} : { year: "numeric" }) })));
  const q = endPlan(p, "2026-12-08", "2026-12-29");
  assert.deepStrictEqual(q.spans, [{ start: "2026-11-30", end: "2026-12-29" }], "a day earlier is a day set by hand");
  assert.deepStrictEqual(endPlan(q, "2026-12-08", "2026-12-30").spans, undefined, "After 1 month: its own length again");
});

test("R1a-4: Change Count opens at the count the card shows: a correction saved before v364 in a Pause package's later stretch (it began a day later then)", () => {
  page({ id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-40), until: day(16), whenDone: "pause", adjust: 1, adjustFor: day(-11) }, [done("a", -8), done("b", -5), done("c", -2)]);
  assert.strictEqual(card(), "4 of 8 | 17 days left");   /* (v365: today counted in) */
  fns.countOpen("c1", tap); fns.render();
  assert.strictEqual(card(), "4 of 8 | 17 days left", "opened: nothing pressed, the same count");
  stop();
});

test("R1a-7: Ends a month's worth on a Pause package that has ended starts it again today (as + and the date box did); a few days' grace keeps her month; on a package that renews now it renews with the others", () => {
  const ended = { id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-60), until: day(-33), whenDone: "pause" };
  let c = page(ended); fns.endsTo("c1", "pp", day(-60), day(26));
  assert.deepStrictEqual([c.plan.startedOn, c.plan.until], [day(LO), day(26)], "a month's worth: from today (v365: Los Angeles's)");
  c = page({ ...ended, startedOn: day(-29), until: day(-2) }); fns.endsTo("c1", "pp", day(-29), day(4));
  assert.deepStrictEqual([c.plan.startedOn, c.plan.until], [day(-29), day(4)], "a few days' grace: her month goes on");
  c = page(ended, [], [PKS[0], { ...PKS[1], whenDone: "renew" }]); fns.endsTo("c1", "pp", day(-60), day(30));
  assert.deepStrictEqual([c.plan.whenDone, c.plan.startedOn, c.plan.until, c.plan.spans], ["renew", day(LO), undefined, [{ start: day(LO), end: day(30) }]], "its package renews now: from today, then a length each (v360's R6-1)");
  stop();
});

test("R1a-6, R1b-1 to R1b-10 on the real page (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r1-probe.mjs")], { encoding: "utf8", timeout: 180000 }));
  assert.ok(!out.error, out.error);
  assert.ok(/ and ends /.test(out.r6.text), "R1a-6: Start over on a package that pauses says its new last day: " + out.r6.text);
  assert.deepStrictEqual(out.b1, { inside: true, clear: true, cut: true }, "R1b-1: a long package name stays in its button, clear of Plan, its words ending in …");
  assert.deepStrictEqual(out.b2, { long: true, scrolls: true }, "R1b-2: fifteen packages: twelve rows, then it scrolls");
  assert.deepStrictEqual(out.b3, { above: true, beside: true }, "R1b-3: the row's height beside Ends takes the tap");
  assert.deepStrictEqual(out.b4, { size: false, done: true }, "R1b-4: Carry over's words under its switch, in When it's done's line");
  assert.deepStrictEqual(out.b5, { closed: true }, "R1b-5: the Ends menu goes when her plan changes under it");
  assert.deepStrictEqual(out.b6, { sunday: "none", monday: "none" }, "R1b-6: no lone half band beside a first day on a Sunday or a last on a Monday");
  assert.deepStrictEqual(out.b7, { disabled: true }, "R1b-7: no Starts: Ends greys");
  assert.ok(out.b8.spread <= 1, "R1b-8: at 320 with a large Text Size the values stay at the right: " + JSON.stringify(out.b8));
  assert.deepStrictEqual(out.b9, { hover: true }, "R1b-9: the mouse's hover on a day in Starts and Ends on a computer");
  assert.deepStrictEqual(out.b10, { closed: true, kept: true }, "R1b-10: a sync's redraw closes Ends' days once her stretch is gone, and keeps the keyboard's place on a day otherwise");
});
