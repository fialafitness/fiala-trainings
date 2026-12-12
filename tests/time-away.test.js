// v361, step 2 of the packages (his picks of 6 Dec 2026 after the pictures in .claude/mockups/packages/, Card-button-time-away.jpg and
// Away-circle-and-line.jpg; "Build step 2", 7 Dec 2026): the package card's "…" where Change was (Change Count and Time Away, the app's own menu),
// Time Away (Starts, Ends, Uses; In person off on her days away when the package has it on by default; a week away that uses a session counts as
// one on the day it begins), the Steel blue plane circle and line while she is away, and the workout's one button named by her package (In person
// or Virtual). The rules here, in the tests' stand-in page; the menu, the sheet, the day picker over it and the motion on the real page in headless
// Chrome (time-away-probe.mjs). Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { fmtDate } from "../app/util.js";
import { awayList, awayOn, awayAhead, awayWeeks, planProgress, sessionNo, nextPlan, planSwitch, validateBackup, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const here = path.dirname(fileURLToPath(import.meta.url));
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };   // this device's day, at noon (never UTC)
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const PK = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true };
const plan10 = (extra = {}) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4, ...extra });
const wk = (id, date, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" }], ...extra });
const done = (id, date) => wk(id, date, { inPerson: true, completedAt: new Date(date + "T15:00:00").toISOString(), completedBy: "trainer" });

function page(plan, { client = false, packages = [PK], list = [] } = {}) {   // his app (or hers) on Jane's page, with this plan
  stop(); fns.closeAway(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(packages)) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", createdAt: "2026-01-01T10:00:00.000Z", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const card = () => ({ more: !$("planMore").hidden, adjust: !$("planAdjust").hidden, steps: !$("planSteps").hidden, renew: !$("planRenew").hidden, away: !$("planAway").hidden, line: $("planCard").classList.contains("away"), big: $("planBig").textContent });   /* (the circle's VoiceOver words: the probe) */
const menu = () => fns.planMenuItems(maps.clients.get("c1")).map((it) => (it.sub ? it.label + " / " + it.sub : it.label));
const pick = (label) => fns.planMenuItems(maps.clients.get("c1")).find((it) => it.label === label).onPick(tap);
const sheet = (values = {}) => { pick("Plan Time Away"); for (const [id, v] of Object.entries(values)) { $(id).value = v; } fns.awPaint(); };
const ip = (id) => !!maps.trainings.get(id).inPerson;
const aways = (c) => (c.plan.away ? c.plan.away.map(({ at, off, ...x }) => x) : c.plan.away);   /* (round 1, R1-1: each also says when it was set and what it took In person off) */
const marked = (id) => !!(maps.trainerState.get(id) && maps.trainerState.get(id).has("inPerson"));

test("the days away: a list on her plan; the one that holds a day, the one still to come, and the weeks that use a session (on the day each begins, up to today, from the package's start)", () => {
  const plan = { id: "p", kind: "sessions", size: 10, startedOn: "2026-11-01", away: [{ from: "2026-11-10", until: "2026-11-20", week: true }, { from: "2026-12-01" }, { from: "bad" }, null, { from: "2026-12-05", until: "2026-12-01" }] };
  assert.strictEqual(awayList(plan).length, 2, "a damaged entry is passed over");
  assert.deepStrictEqual([awayOn(plan, "2026-11-10"), awayOn(plan, "2026-11-20"), awayOn(plan, "2026-11-21"), awayOn(plan, "2027-03-01")], [plan.away[0], plan.away[0], null, plan.away[1]], "first and last days inclusive; with no end, until he turns it off");
  assert.deepStrictEqual([awayAhead(plan, "2026-11-25"), awayAhead(plan, "2026-12-01")], [plan.away[1], null]);
  assert.deepStrictEqual(awayWeeks(plan, "2026-12-10"), ["2026-11-10", "2026-11-17"], "two weeks begun before its last day; the open one uses nothing");
  assert.deepStrictEqual(awayWeeks(plan, "2026-11-12"), ["2026-11-10"], "a week counts from its first day, never before today");
  assert.deepStrictEqual(awayWeeks({ ...plan, startedOn: "2026-11-12" }, "2026-12-10"), ["2026-11-17"], "a week begun before the package started is not this package's");
  assert.deepStrictEqual([awayList(null), awayList({}), awayList({ away: "x" })], [[], [], []]);
});

test("a week away that uses a session counts on the card and takes its number among her sessions by its day", () => {
  const p = plan10({ adjust: 0, startedOn: day(-40), away: [{ from: day(-25), until: day(-12), week: true }] });
  const a = done("a", day(-30)), b = done("b", day(-5)), c = wk("c", day(3), { inPerson: true }), list = [a, b, c];
  assert.deepStrictEqual(awayWeeks(p, day(0)), [day(-25), day(-18)]);
  const pr = planProgress(p, list); assert.deepStrictEqual([pr.used, pr.inPack, pr.left], [4, 4, 6], "2 sessions and 2 weeks away");
  assert.deepStrictEqual([sessionNo(p, list, a).n, sessionNo(p, list, b).n, sessionNo(p, list, c).n], [1, 4, 5], "before the time away 1; after it 4 (the weeks took 2 and 3); planned next 5");
  const free = { ...p, away: [{ from: day(-25), until: day(-12) }] };
  assert.deepStrictEqual([planProgress(free, list).used, sessionNo(free, list, b).n], [2, 2], "Nothing: the time away uses no session");
});

test("a package switch keeps her time away: the whole list when the count goes on from the open package, only the one going on otherwise", () => {
  const away = [{ from: day(-30), until: day(-20), week: true }, { from: day(-2) }];
  const old = plan10({ adjust: 0, startedOn: day(-40), away }), list = [done("a", day(-35))];
  const n = nextPlan(old, { id: "p20", name: "20 sessions", kind: "sessions", size: 20 }, list, day(0));
  assert.deepStrictEqual(n.away, away, "10 -> 20 goes on from the open package: its weeks still count");
  assert.strictEqual(planProgress(n, list).used, planProgress(old, list).used, "the same count after the switch");
  const m = nextPlan(old, { id: "pm", name: "Month", kind: "monthly", size: null }, list, day(0));
  assert.deepStrictEqual(m.away, [{ from: day(-2) }], "a new package starting today: the time away going on, not the ones over");
  assert.strictEqual(nextPlan(plan10(), { id: "pm", name: "Month", kind: "monthly" }, [], day(0)).away, undefined, "none, none");
  assert.deepStrictEqual(planSwitch({ plan: old }, { id: "p20", name: "20 sessions", kind: "sessions", size: 20 }, list, day(0)).plan.away, away);
});

test("a backup with Time Away is a backup; a wrong kind of value is not", () => {
  const C1 = "11111111-1111-4111-8111-111111111111";
  const file = (away) => ({ app: "fiala-trainings", clients: { [C1]: { id: C1, name: "Jane", plan: { id: "p", name: "Ten", kind: "sessions", size: 10, away } } }, trainings: {} });
  const ok = (d) => { try { validateBackup(d); return true; } catch (_) { return false; } };
  assert.deepStrictEqual([ok(file([{ from: "2026-12-01", until: "2026-12-07", week: true }, { from: "2026-12-10" }])), ok(file(undefined)), ok(file([]))], [true, true, true]);
  assert.deepStrictEqual([ok(file({ from: "2026-12-01" })), ok(file([{ until: "2026-12-07" }])), ok(file([{ from: "2026-12-01", week: "yes" }])), ok(file(["2026-12-01"]))], [false, false, false, false]);
});

test("the card's \"…\" where Change was: Change Count and Time Away for a Sessions package, Plan & Access and Time Away for a Time package; none in her app or while on hold", () => {
  page(plan10()); assert.deepStrictEqual([card().more, card().adjust], [true, true]); assert.deepStrictEqual(menu(), ["Change Count", "Time Away", "Plan Time Away"]);
  page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(19) }); assert.deepStrictEqual(menu(), ["Plan & Access", "Time Away", "Plan Time Away"]);
  pick("Plan & Access"); assert.strictEqual(fns.settingsPage().open, "plan", "a Time plan's Plan & Access opens its page, as Change did");
  page(plan10(), { client: true }); assert.deepStrictEqual([card().adjust], [false], "her app: no button");
  page(plan10({ adjust: 10, whenDone: "pause", packs: 1 })); assert.deepStrictEqual([card().more, card().renew], [false, true], "on hold: Renew alone, as before");
});

test("Change Count: the − + and Cancel Save, as Change opened them (its + and Save: plan-switch.test.js, plan-until.test.js)", () => {
  page(plan10());
  pick("Change Count"); assert.deepStrictEqual([card().steps, card().more, $("planActions").hidden], [true, false, false]);
  assert.strictEqual(maps.clients.get("c1").plan.adjust, 4, "nothing saved before Save");
  page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(19) }); fns.countOpen("c1", tap); assert.strictEqual(card().steps, false, "a Time plan has no count to change");
});

test("Time Away, the defaults: from today until he turns it off, using nothing; her planned In person workouts on those days switch off, finished ones and days before stay", () => {
  const c = page(plan10(), { list: [wk("t1", day(0), { inPerson: true }), wk("t2", day(3), { inPerson: true }), done("t3", day(-1)), wk("t4", day(-3), { inPerson: true })] });
  sheet();
  assert.deepStrictEqual(fns.awState(), { cid: "c1", from: day(0), until: day(6), ends: "off", uses: "none", holds: false });
  assert.deepStrictEqual([$("awSheet").hidden, $("awWho").textContent, $("awFrom").textContent, $("awUntilRow").hidden, $("awUsesList").hidden], [false, "Jane Smith · In-home 10", "Today", true, false]);
  assert.strictEqual($("awFoot").textContent, "While Jane is away, new workouts start with In person off, and planned In person workouts on these days switch off. Finished workouts don’t change. The time away uses no sessions.");
  fns.awSave(tap);
  assert.deepStrictEqual([$("awSheet").hidden, aways(c)], [true, [{ from: day(0) }]]);
  assert.deepStrictEqual([ip("t1"), ip("t2"), ip("t3"), ip("t4")], [false, false, true, true], "planned today and on: off; finished: as it was; before the first day: as it was");
  assert.deepStrictEqual([marked("t1"), marked("t2"), marked("t3")], [true, true, false], "his change, for the merge");
  assert.ok(maps.planTouched.has("c1") && maps.dirty.has("clients/c1") && maps.dirty.has("trainings/t1"), "saved: her plan and the workouts switched");
  assert.deepStrictEqual([card().away, card().line, card().big], [true, true, "5 of 10"], "the plane circle and the Steel blue line; nothing used (5: the 4 counted and yesterday's In person session)");
  assert.deepStrictEqual(menu(), ["Change Count", "End Time Away"], "until he turns it off: no line under it (his \"I don't think I need the line until you turn it off\")");
});

test("Time Away in one tap (his ask: \"just turn it on and off manually without adding dates\"; his pick after the picture): on at once, from today until he turns it off, using nothing; End Time Away turns it off", () => {
  const c = page(plan10(), { list: [wk("t1", day(0), { inPerson: true }), wk("t2", day(4), { inPerson: true }), done("t3", day(-1))] });
  pick("Time Away");
  assert.deepStrictEqual([fns.awState(), $("awSheet").hidden, aways(c)], [null, true, [{ from: day(0) }]], "no sheet");
  assert.deepStrictEqual([ip("t1"), ip("t2"), ip("t3"), marked("t1"), card().away, card().line, card().big], [false, false, true, true, true, true, "5 of 10"], "her planned In person workouts off, the plane and the line, nothing used");
  assert.ok(maps.planTouched.has("c1") && maps.dirty.has("clients/c1"), "saved");
  assert.deepStrictEqual(menu(), ["Change Count", "End Time Away"]);
  fns.awayQuick("c1", tap); assert.deepStrictEqual(aways(c), [{ from: day(0) }], "a second tap (another device's, or a menu drawn before) adds nothing");
  pick("End Time Away");
  assert.deepStrictEqual([c.plan.away, ip("t1"), ip("t2"), card().away, menu().slice(1)], [undefined, true, true, false, ["Time Away", "Plan Time Away"]], "off: as if never set, In person back");
  page(plan10(), { client: true }); fns.awayQuick("c1", tap); assert.strictEqual(maps.clients.get("c1").plan.away, undefined, "never in her app");
});

test("Ends: after 1 week, after 2 weeks, or on a date (its last day); Uses: 1 session a week counts at once", () => {
  let c = page(plan10()); sheet({ awEnds: "1" }); fns.awSave(tap); assert.deepStrictEqual(aways(c), [{ from: day(0), until: day(6) }]);
  assert.deepStrictEqual(menu()[1], "End Time Away / Until " + fmtDate(day(6)), "the menu says how long it lasts, as Control Center says of a Focus");
  c = page(plan10()); sheet({ awEnds: "2" }); fns.awSave(tap); assert.deepStrictEqual(aways(c), [{ from: day(0), until: day(13) }]);
  c = page(plan10()); sheet({ awEnds: "date" }); assert.strictEqual($("awUntilRow").hidden, false); fns.awSet({ until: day(9) }); assert.strictEqual(fns.awState().holds, true); fns.awSave(tap); assert.deepStrictEqual(aways(c), [{ from: day(0), until: day(9) }]);
  c = page(plan10()); sheet({ awUses: "week" });
  assert.match($("awFoot").textContent, /Each week away uses one session, counted on its first day\.$/);
  fns.awSave(tap); assert.deepStrictEqual([aways(c), card().big], [[{ from: day(0), week: true }], "5 of 10"], "its first week: a session now");
});

test("a new workout on a day she is away starts with In person off; one after her last day, on (the package's default)", () => {
  const c = page(plan10({ away: [{ from: day(0), until: day(6) }] }));
  const a = fns.addTraining("c1", null, day(2), true), b = fns.addTraining("c1", null, day(7), true);
  assert.deepStrictEqual([ip(a), ip(b)], [false, true]);
  const copy = fns.addTraining("c1", { title: "Copy", rows: [], inPerson: true }, day(3), true);
  assert.strictEqual(ip(copy), false, "a workout copied onto a day away: off too");
  assert.ok(c.plan.away.length === 1);
});

test("End Time Away: ended yesterday, kept only while its weeks count, and In person back on her planned workouts from today in its days; one begun today goes as if never set", () => {
  let c = page(plan10({ away: [{ from: day(-3) }] }), { list: [wk("t1", day(-2), { awayOff: true }), wk("t2", day(0), { awayOff: true }), wk("t3", day(4), { awayOff: true }), done("t4", day(-1))] });   /* (as the time away left them: it took In person off these three, round 3's marks) */
  pick("End Time Away");
  assert.deepStrictEqual([c.plan.away, ip("t1"), ip("t2"), ip("t3"), ip("t4")], [undefined, false, true, true, true], "nothing kept (it used nothing); today on: In person again");
  assert.deepStrictEqual([card().away, card().line, menu().slice(1)], [false, false, ["Time Away", "Plan Time Away"]]);
  c = page(plan10({ away: [{ from: day(-8), week: true }] }));
  assert.strictEqual(card().big, "6 of 10", "two weeks begun: 2 sessions");
  pick("End Time Away");
  assert.deepStrictEqual([c.plan.away, card().big], [[{ from: day(-8), week: true, until: day(-1) }], "6 of 10"], "ended yesterday: its weeks still count");
  c = page(plan10({ away: [{ from: day(0), week: true }] }), { list: [wk("t5", day(0), { awayOff: true })] });
  assert.strictEqual(card().big, "5 of 10");
  pick("End Time Away");
  assert.deepStrictEqual([c.plan.away, card().big, ip("t5")], [undefined, "4 of 10", true], "set today and ended today: as if never set");
});

test("one still to come: the menu says Cancel Time Away with its first day; Cancel takes it off and puts In person back", () => {
  const c = page(plan10(), { list: [wk("t1", day(5), { inPerson: true })] });
  const shown = new Date(day(3) + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(day(3).slice(0, 4) === String(new Date().getFullYear()) ? {} : { year: "numeric" }) });
  sheet(); fns.awSet({ from: day(3) }); assert.strictEqual($("awFrom").textContent, shown); fns.awSave(tap);
  assert.deepStrictEqual([aways(c), ip("t1"), card().away], [[{ from: day(3) }], false, false], "set ahead: her days switch now; the card shows it from its first day");
  assert.deepStrictEqual(menu(), ["Change Count", "Cancel Time Away / Starts " + fmtDate(day(3))]);
  fns.openAway("c1", tap); assert.strictEqual(fns.awState(), null, "one at a time");
  pick("Cancel Time Away");
  assert.deepStrictEqual([c.plan.away, ip("t1"), menu().slice(1)], [undefined, true, ["Time Away", "Plan Time Away"]]);
});

test("a package with In person off by default switches nothing; a Time package has no Uses (and never uses a session)", () => {
  let c = page(plan10(), { packages: [{ ...PK, inPerson: false }], list: [wk("t1", day(1), { inPerson: true })] });
  sheet(); assert.strictEqual($("awFoot").textContent, "In person isn’t on by default in this package, so no workout switches. The time away uses no sessions.");
  fns.awSave(tap); assert.deepStrictEqual([ip("t1"), card().away], [true, true], "his own In person workout stays; she still shows away");
  c = page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(19) }, { packages: [{ id: "pm", name: "4-week plan", kind: "monthly", size: null }] });
  sheet({ awUses: "week" }); assert.deepStrictEqual([$("awUsesList").hidden, $("awFoot").textContent], [true, "In person isn’t on by default in this package, so no workout switches."]);
  fns.awSave(tap); assert.deepStrictEqual([aways(c), card().away, card().line], [[{ from: day(0) }], true, true], "the plane and the line on a Time plan too");
});

test("Virtual: the sheet says Virtual for a Virtual package (the workout's one button reading Virtual: the probe)", () => {
  const V = { ...PK, id: "pv", name: "Virtual 10", sessionType: "virtual" };
  page({ ...plan10(), id: "pv", name: "Virtual 10", sessionType: "virtual" }, { packages: [V], list: [wk("t1", day(0), { inPerson: true })] });
  sheet(); assert.match($("awFoot").textContent, /^While Jane is away, new workouts start with Virtual off, and planned Virtual workouts on these days switch off\./); fns.closeAway();
});

test("her app: the plane circle and the Steel blue line on her card, no button", () => {
  page(plan10({ clientName: "10 Sessions", away: [{ from: day(-1), until: day(5) }] }), { client: true });
  assert.deepStrictEqual([card().away, card().line, card().adjust, $("planName").textContent], [true, true, false, "10 Sessions"]);
});

test("the sheet's guards: a Time Away set meanwhile on his other device stands (the check writes nothing); ✕ and the dim close it unsaved", () => {
  const c = page(plan10());
  sheet(); c.plan = { ...c.plan, away: [{ from: day(0), until: day(2) }] }; fns.awSave(tap);
  assert.deepStrictEqual([$("awSheet").hidden, c.plan.away], [true, [{ from: day(0), until: day(2) }]]);
  const d = page(plan10()); sheet({ awEnds: "1" }); fns.closeAway();
  assert.deepStrictEqual([d.plan.away, fns.awState(), $("awSheet").hidden], [undefined, null, true]);
});

test("two devices: his Time Away on the Mac and a Change Count on the iPad, before either synced: both stand", async () => {
  const C = "5a1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", sb = makeSupabase(); stop(); fns.closeAway(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  sb.seed("ft_clients", TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 999, builtinsAdopted: true, packages: [PK] });
  const P = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4 };
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: P });
  await fns.syncDownNow(); await settle();
  fns.planMenuItems(maps.clients.get(C)).find((it) => it.label === "Time Away").onPick(tap);   // one tap
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: { ...P, adjust: 5 } });   // the iPad's Change Count, saved first
  await settle();
  const server = sb.tables.ft_clients.get(C).data.plan;
  assert.deepStrictEqual([server.adjust, server.away.map(({ at, off, ...x }) => x)], [5, [{ from: day(0) }]]);
  stop();
});

test("on the real page (headless Chrome): the \"…\" disc, the real menu, the sheet with the day picker over it, the plane's pop and the line's turn, End Time Away", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "time-away-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
  assert.strictEqual(out.error, undefined, out.error);
  assert.deepStrictEqual(out.disc, { w: 36, h: 36, hit: 44, label: "More", bg: out.disc.bg, right: true }, "36 points, a 44-point target, at the card's right edge where Change was");
  assert.deepStrictEqual(out.menu, ["Change Count", "Time Away", "Plan Time Away"], "the app's own menu, under the disc");
  assert.deepStrictEqual(out.quick, { sheet: false, dot: true, menu: ["Change Count", "End Time Away"], off: false }, "Time Away in one tap: no sheet, the plane at once; End Time Away, with no line under it, turns it off in one tap");
  assert.deepStrictEqual(out.sheet, { open: true, title: "Time Away", who: "Jane Smith · In-home 10", starts: "Today", ends: "When I turn it off", uses: "Nothing", pill: true, focusX: true });
  assert.deepStrictEqual(out.picker, { open: true, onTop: true, sheetInert: true, before: true, escKeepsSheet: true }, "the day picker over the sheet; Escape closes the picker only");
  assert.deepStrictEqual(out.saved.closed, true);
  assert.ok(out.saved.mid > 0.05 && out.saved.mid < 0.95, "the line turns Steel blue in half a second (" + out.saved.mid + " at 120 ms)");
  assert.deepStrictEqual([out.saved.end, out.saved.pop, out.saved.dot], [1, true, { w: 22, h: 22, bg: "rgb(94, 140, 167)" }], "the plane in its Steel blue circle pops in");
  assert.deepStrictEqual(out.track, "rgba(94, 140, 167, 0.18)");
  assert.deepStrictEqual(out.opened, { line: 1, pop: false }, "her page opened anew while she is away: drawn as it is, no turn, no pop");
  assert.deepStrictEqual(out.calm, { line: 1, pop: false }, "Reduce Motion: at once");
  assert.deepStrictEqual(out.ended, { dot: false, end: 0 }, "End Time Away: the purple back");
  assert.deepStrictEqual(out.client, { dot: true, more: false }, "her app: the circle, no button");
  assert.deepStrictEqual(out.dark, { dot: "rgb(94, 140, 167)", track: "rgba(94, 140, 167, 0.18)" }, "dark: the same Steel blue");
  assert.deepStrictEqual(out.double, { open: true, steps: false, ends: "off", uses: "none" }, "a double tap on the menu's Time Away: the sheet, nothing more (its rows take nothing in their first 350 ms)");
  assert.deepStrictEqual(out.voice, { open: "Away", until: "Away until " + fmtDate(day(6)) }, "VoiceOver hears the plane: Away, and until when");
  assert.deepStrictEqual(out.pill, { virtual: "Virtual · Session 5 of 10", person: "In person · Session 5 of 10" }, "the workout's one button, named by her package (his pick)");
});
