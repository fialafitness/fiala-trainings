// v364 (his asks and picks of 8 Dec 2026, after the pictures Not-done.jpg, Month-and-Plan.jpg, Starts-idea.jpg, Ends-editable.jpg and Sunday-end.jpg in
// .claude/mockups/packages/; "Build it"): Carry over right under When it's done; Plan & Access's Plan, Starts and Ends as the app's own menus, Starts and
// Ends in place of Active until and +4 weeks (the package's days coloured in the day picker, Ends a day or more past its length, a renewing package
// renewing from the day after); the day already set marked in every day picker; the monthly report's Month as the app's own long menu; a paused client
// made Active again: the workouts she missed meanwhile are read, not all in his Notifications at once. Each test fails on v363. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday, daysLater } from "../app/util.js";
import { TEMPLATES_ID, planPeriod, stretchOf, periodSessions, nextPlan, validateBackup, planDates, startPlan, endPlan, spanWords, sundayAfter, lastDayOf } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];
const day = (n) => daysLater(BASE, n);
const R = (startedOn, extra = {}) => ({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", startedOn, ...extra });
const P = (startedOn, until, extra = {}) => ({ id: "pp", name: "4-Week Program", kind: "monthly", size: null, whenDone: "pause", startedOn, until, ...extra });
const span = (p, d) => { const x = planPeriod(p, d); return x.start + ".." + daysLater(x.end, -1); };   // a renewing stretch, its first and last day

test("v364 (his example, Sunday-end.jpg): she starts on a Wednesday, Ends on the Sunday after 4 weeks; it renews every 4 weeks from the Monday after, Monday to Sunday each time", () => {
  const p = R("2026-12-09"), d = planDates(p, "2026-12-20");
  assert.deepStrictEqual(d, { start: "2026-12-09", end: "2027-01-05", natural: "2027-01-05", renew: true }, "4 weeks from Wed, Dec 9: Tue, Jan 5, and it would renew the next day");
  assert.strictEqual(sundayAfter(d.natural), "2027-01-10");
  const q = endPlan(p, "2026-12-20", "2027-01-10");
  assert.deepStrictEqual(q.spans, [{ start: "2026-12-09", end: "2027-01-10" }]);
  assert.deepStrictEqual(["2026-12-20", "2027-01-10", "2027-01-11", "2027-02-07", "2027-02-08", "2027-03-07"].map((x) => span(q, x)), ["2026-12-09..2027-01-10", "2026-12-09..2027-01-10", "2027-01-11..2027-02-07", "2027-01-11..2027-02-07", "2027-02-08..2027-03-07", "2027-02-08..2027-03-07"], "Jan 11 to Feb 7, Feb 8 to Mar 7");
  assert.strictEqual(spanWords("2026-12-09", "2027-01-10", "weeks"), "4 weeks and 5 days");
  assert.deepStrictEqual(endPlan(q, "2026-12-20", "2027-01-05").spans, undefined, "After 4 weeks: back to its own length");
});

test("v364: Ends a day or two past its length on a package that pauses is its last day; a stretch is one length, so two months asked are two even stretches", () => {
  const p = P("2026-12-07", "2027-01-03");
  assert.deepStrictEqual(planDates(p, "2026-12-10"), { start: "2026-12-07", end: "2027-01-03", natural: "2027-01-03", renew: false }, "4 weeks from Monday, Dec 7: Sunday, Jan 3 (Ends-editable.jpg)");
  assert.strictEqual(endPlan(p, "2026-12-10", "2027-01-05").until, "2027-01-05");
  assert.strictEqual(spanWords("2026-12-07", "2027-01-05", "weeks"), "4 weeks and 2 days");
  const two = endPlan(p, "2026-12-10", "2027-01-31");
  assert.deepStrictEqual(["2026-12-07", "2027-01-03", "2027-01-04", "2027-01-31"].map((x) => { const s = stretchOf(two, x); return s.start + ".." + (s.open ? daysLater(s.end, -1) : s.end); }), ["2026-12-07..2027-01-03", "2026-12-07..2027-01-03", "2027-01-04..2027-01-31", "2027-01-04..2027-01-31"], "28 days each (v363: 29, then 27)");
  assert.deepStrictEqual(planDates(two, "2027-01-10"), { start: "2027-01-04", end: "2027-01-31", natural: "2027-01-31", renew: false }, "Starts and Ends tell the stretch she is in");
});

test("v364: a new package that pauses runs its length, its last day the day before one length on; a month from the 31st, as its renewal", () => {
  assert.strictEqual(nextPlan(null, { id: "pp", name: "4-Week Program", kind: "monthly", whenDone: "pause" }, [], "2026-12-07").until, "2027-01-03");
  assert.strictEqual(nextPlan(null, { id: "m", name: "Monthly", kind: "monthly", length: 1, unit: "months" }, [], "2026-01-31").until, "2026-02-27");
  assert.strictEqual(lastDayOf("2026-01-31", { length: 1, unit: "months" }), "2026-02-27");
  assert.strictEqual(spanWords("2026-12-14", "2027-01-16", "months"), "1 month and 3 days");
});

test("v364: Starts starts the package over on that day: one length from it, its count from 0 (no correction, nothing carried in, no last day set by hand)", () => {
  const p = R("2026-10-01", { carry: true, carryFrom: { start: "2026-10-01", n: 0 }, adjust: 2, adjustFor: "2026-11-26", adjustBy: { "2026-10-29": 1 }, spans: [{ start: "2026-11-26", end: "2026-12-27" }] });
  assert.deepStrictEqual(startPlan(p, "2026-12-14"), { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", startedOn: "2026-12-14", carry: true, carryFrom: { start: "2026-12-14", n: 0 } });
  assert.deepStrictEqual(startPlan(P("2026-11-01", "2026-11-28"), "2026-12-14"), P("2026-12-14", "2027-01-10"), "a package that pauses: its last day four weeks on");
});

test("v364: a correction made before v364 in a Pause package's later stretch (it began a day later then) still counts, after a switch to Renew too", () => {
  const list = ["a", "b", "c"].map((id, k) => ({ id, clientId: "c1", date: day(-8 + 3 * k), completedAt: day(-8 + 3 * k) + "T12:00:00.000Z", inPerson: true, skippedAt: null, rows: [] }));
  const p = P(day(-40), day(16), { size: 8, adjust: 1, adjustFor: day(-11) });   /* (v363: her second stretch began on day -11; now on day -12) */
  assert.strictEqual(periodSessions(p, list, BASE).used, 4);
  assert.strictEqual(periodSessions({ ...p, whenDone: "renew", startedOn: day(-12), until: undefined }, list, BASE).used, 4);
});

test("v364: a backup with a renewing package's stretches set by hand is a backup; a wrong kind of value is not", () => {
  const C1 = "11111111-1111-4111-8111-111111111111", file = (spans) => ({ app: "fiala-trainings", clients: { [C1]: { id: C1, name: "Jane", plan: { id: "p", name: "Concierge Month", kind: "monthly", size: 8, whenDone: "renew", startedOn: "2026-12-09", spans } } }, trainings: {} });
  const ok = (d) => { try { validateBackup(d); return true; } catch (_) { return false; } };
  assert.deepStrictEqual([ok(file([{ start: "2026-12-09", end: "2027-01-10" }])), ok(file(undefined)), ok(file([]))], [true, true, true]);
  assert.deepStrictEqual([ok(file("2027-01-10")), ok(file([{ start: "2026-12-09" }])), ok(file([{ start: "2026-12-09", end: 5 }])), ok(file(["2026-12-09"]))], [false, false, false, false]);
});

test("v364 (v358's R2-5, his pick): a paused client made Active again: the workouts she missed while paused are read, not all in his Notifications at once; they still read missed on her calendar", () => {
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, paused: true });
  const row = { id: "r", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" };
  for (const n of [-6, -4, -2]) maps.trainings.set("m" + n, { id: "m" + n, clientId: "c1", title: "Legs", date: day(n), createdAt: day(n - 7) + "T12:00:00.000Z", completedAt: null, inPerson: true, skippedAt: null, rows: [{ ...row, id: "r" + n }] });
  app.set({ view: { name: "client", id: "c1" } }); fns.render();
  assert.strictEqual(fns.clientNews(maps.clients.get("c1")).others.filter((o) => o.k === "miss").length, 3, "three missed while she was paused");
  fns.accessSet("c1", false);
  const c = maps.clients.get("c1");
  assert.deepStrictEqual([c.paused, fns.clientNews(c).others.filter((o) => o.k === "miss").length], [false, 0], "Active: none of them is news");
  assert.ok(fns.inboxItems().every((it) => it.k !== "miss"), "nothing missed in his Notifications");
  assert.ok(maps.dirty.has("clients/c1"), "read on his other devices too (saved)");
  for (const n of [-6, -4, -2]) assert.strictEqual(fns.workoutStatus ? fns.workoutStatus(maps.trainings.get("m" + n), fns.today()) : "missed", "missed");
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
});

test("v364 on the real page (headless Chrome): Carry over under When it's done; Plan, Starts and Ends as the app's own menus; the day picker's coloured days, its line, Cancel and Done; the day already set marked; the report's Month", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-probe.mjs")], { encoding: "utf8", timeout: 180000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual(out.carry, { renew: ["When it’s done", "Carry over unused sessions"], pause: ["When it’s done"], sessions: ["Length", "Sessions included", "Sessions", "Session type", "In person by default"] }, "Carry over right under When it's done, with Renew; the sessions' card without it (Not-done.jpg)");
  const m = out.menus, nat = daysLater(m.s0, 27), wd = (d) => new Date(d + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(new Date(d + "T12:00:00").getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
  assert.deepStrictEqual(m.kind, { plan: "BUTTON", starts: "BUTTON", ends: "BUTTON" }, "the app's own pop-up buttons, never the browser's select or date box");
  assert.deepStrictEqual(m.planRows.map((r) => [r.label, r.ticked]), [["None", false], ["Concierge Month", false], ["4-Week Program", true], ["In-home 10", false]], "Plan: the app's menu, the package in effect ticked (Month-and-Plan.jpg)");
  assert.deepStrictEqual(m.startRows, [{ label: "Today", sub: "", ticked: false }, { label: "Select Date", sub: wd(m.s0), ticked: true }], "Starts: Today or Select Date (Starts-idea.jpg)");
  assert.deepStrictEqual(m.endRows, [{ label: "After 4 weeks", sub: wd(nat), ticked: true }, { label: "Sunday after 4 weeks", sub: wd(sundayAfter(nat)), ticked: false }, { label: "Select Date", sub: "", ticked: false }], "Ends: After 4 weeks, Sunday after 4 weeks (her 4 weeks end on a Tuesday), Select Date (Sunday-end.jpg)");
  assert.deepStrictEqual([m.values, m.foot], [[wd(m.s0), wd(nat)], true], "the rows' days; no grey line while Ends is her own length");
  const e = out.ends;
  assert.deepStrictEqual(e.open, { title: "Ends", foot: true, line: "4 weeks · Ends " + wd(nat), sel: 0 }, "Select Date: the days, their line and Done");
  assert.deepStrictEqual(e.look, { days: 30, more: 2, end: daysLater(nat, 2), start: m.s0, light: "rgba(111, 107, 153, 0.17)", dark: "rgba(111, 107, 153, 0.36)", circle: "rgb(111, 107, 153)", number: "rgb(255, 255, 255)", line: "4 weeks and 2 days · Ends " + wd(daysLater(nat, 2)), still: true }, "a day two past its length tapped: her 4 weeks light, the 2 days added darker, the last day in the purple circle (Ends-editable.jpg); nothing saved yet");
  assert.deepStrictEqual(e.cancelled, { closed: true, same: true }, "Cancel changes nothing");
  assert.deepStrictEqual(e.done, { closed: true, until: true, end: wd(daysLater(nat, 2)), foot: "4 weeks and 2 days." }, "Done: Ends that day, the grey line under it");
  assert.deepStrictEqual(e.after.map((r) => [r.label, r.sub, r.ticked]), [["After 4 weeks", wd(nat), false], ["Sunday after 4 weeks", wd(sundayAfter(nat)), false], ["Select Date", wd(daysLater(nat, 2)), true]], "its menu then: Select Date ticked with the day (After 4 weeks puts it back)");
  const s = out.starts;
  assert.deepStrictEqual([s.look.days, s.look.more, s.look.start, /^4 weeks · Ends /.test(s.look.line)], [28, 0, true, true], "Starts' Select Date: a day tapped colours its 4 weeks (Starts-idea.jpg)");
  assert.deepStrictEqual(s.ask && s.ask.yes, "Start Over", "on a package already running Done asks first: it starts over from that day, sessions too");
  assert.deepStrictEqual([s.saved.startedOn, s.saved.carryFrom, /^Jane sees no workouts until .+, when their package starts\. Then it renews every 4 weeks, starting /.test(s.saved.foot)], [true, true, true], "Start Over: her package from that day, its count from 0; a renewing package says when it renews (v365: started over on a later day, it says first that she sees no workouts until then)");
  assert.deepStrictEqual(out.mark, { sel: true, bg: "rgba(111, 107, 153, 0.16)", color: "rgb(102, 98, 143)", weight: "600", today: "rgb(29, 29, 31)", foot: true }, "a day picker opened on a day already set (Reschedule) marks it: the purple at a breath, its number in purple; today keeps its black; no Done");
  const mo = out.month;
  assert.deepStrictEqual([mo.kind, mo.first, mo.menu.rows, mo.menu.ticked, mo.menu.first, mo.menu.long, mo.menu.scrolls, mo.menu.onTop], ["BUTTON", mo.menu.first, 25, 0, mo.menu.first, true, true, true], "Month: the app's own menu over the sheet, this month ticked, 25 months, twelve in view then it scrolls (Month-and-Plan.jpg)");
  assert.deepStrictEqual(mo.picked, { value: mo.picked.value, words: mo.second, sheet: true }, "a month picked: its words on the button, the sheet still up");
  assert.ok(/^\d{4}-\d{2}$/.test(mo.picked.value), mo.picked.value);
  assert.deepStrictEqual(mo.escaped, { menu: false, sheet: true }, "Escape with the menu up closes the menu alone");
});

test("v364: Renew <-> Pause on her package (his edit of the package) keeps a last day he set on the stretch she is in (round 3: a Pause package keeps it as a span too, never read while it pauses)", () => {
  const renewing = R(day(-10), { spans: [{ start: day(-10), end: day(22) }] });
  const toPause = fns.replan(renewing, { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }, []);
  assert.deepStrictEqual([toPause.until, toPause.spans], [day(22), [{ start: day(-10), end: day(22) }]], "Renew -> Pause: the stretch she is in ends on the day he set (its span kept)");
  const pausing = P(day(-10), day(22), { size: 8 });
  const toRenew = fns.replan(pausing, { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, whenDone: "renew" }, []);
  assert.deepStrictEqual([toRenew.until, toRenew.spans, span(toRenew, day(0)), span(toRenew, day(23))], [undefined, [{ start: day(-10), end: day(22) }], day(-10) + ".." + day(22), day(23) + ".." + day(50)], "Pause -> Renew: her last day stays, the next renews from the day after");
  const plain = fns.replan(P(day(-10), day(17), { size: 8 }), { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, whenDone: "renew" }, []);
  assert.deepStrictEqual(plain.spans, undefined, "her own length: nothing set by hand");
});
