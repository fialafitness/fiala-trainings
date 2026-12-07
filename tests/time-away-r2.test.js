// v361's check round 2 (Time Away): each finding with a test that fails on the build before its fix (checks-v316/v361/findings-r2/R2.txt).
// The look and the keyboard on the real page: time-away-probe.mjs's r2 step. Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { planSwitch, planProgress, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const here = path.dirname(fileURLToPath(import.meta.url));
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const PK = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true };
const PT = { id: "pt", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true };
const plan10 = (extra = {}) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4, ...extra });
const row = (id, extra = {}) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const wk = (id, date, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r" + id)], ...extra });
function page(plan, { packages = [PK, PT], list = [] } = {}) {
  stop(); fns.closeAway(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(packages)) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", createdAt: "2026-01-01T10:00:00.000Z", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const items = () => fns.planMenuItems(maps.clients.get("c1"));
const pick = (label) => items().find((it) => it.label === label).onPick(tap);
const ip = (id) => !!maps.trainings.get(id).inPerson;
const planAway = (from, until) => { pick("Plan Time Away"); fns.awSet({ from, until }); $("awEnds").value = "date"; fns.awPaint(); fns.awSave(tap); };
const T = (id) => ({ id, title: "Workout " + id, rows: [row("x" + id)] });
const byDay = () => [...maps.trainings.values()].filter((t) => t.clientId === "c1").sort((a, b) => a.date.localeCompare(b.date)).map((t) => [t.date, !!t.inPerson]);

test("R2-1: a workout off for her time away and moved out of its days comes back In person: by his move at once; by hers (or his other device's), or a time away run out, at the next sync", () => {
  const c = page(plan10(), { list: [wk("t5", day(5), { inPerson: true }), wk("t6", day(6), { inPerson: true })] });
  planAway(day(3), day(9));
  assert.deepStrictEqual([ip("t5"), ip("t6")], [false, false]);
  fns.moveWorkout("t5", day(12));
  assert.strictEqual(ip("t5"), true, "his move out of its days: In person at once");
  maps.trainings.get("t6").date = day(11);   // her Reschedule (or his iPad's), arrived by a sync
  fns.awayKeep(c);
  assert.strictEqual(ip("t6"), true, "her move: at the sync after it");
  assert.deepStrictEqual([maps.trainings.get("t5").awayOff, maps.trainings.get("t6").awayOff], [undefined, undefined], "their marks gone");
  const d = page(plan10({ away: [{ from: day(-9), until: day(-1) }] }), { list: [wk("u1", day(2), { awayOff: true })] });   // a time away that ran out yesterday; its workout moved to the day after tomorrow meanwhile
  fns.awayKeep(d);
  assert.strictEqual(ip("u1"), true, "run out: back on");
});

test("R2-2, R2-5: an empty workout filled from a template: onto a day away it goes off and on the list (End puts it back); made on a day away and filled onto the days after, it comes back on", () => {
  let c = page(plan10(), { list: [wk("e", day(0), { inPerson: true, rows: [], createdAt: "2026-11-01T09:00:00.000Z" })] });   // made before the time away
  planAway(day(3), day(9));
  fns.useWeek([T("A"), T("B")], "c1", day(4), "e");
  assert.deepStrictEqual(byDay(), [[day(4), false], [day(5), false]]);
  pick("Cancel Time Away");
  assert.deepStrictEqual(byDay(), [[day(4), true], [day(5), true]], "the whole week back");
  c = page(plan10());
  planAway(day(0), day(6));
  const e = fns.addTraining("c1", null, day(0), true);   // + while she is away: starts off
  assert.strictEqual(ip(e), false);
  fns.useWeek([T("A"), T("B"), T("C")], "c1", day(10), e);
  assert.deepStrictEqual(byDay(), [[day(10), true], [day(11), true], [day(12), true]], "her first week back reads one way");
});

test("R2-3: End Time Away puts back what it took off even when her package no longer has In person on by default, or is deleted", () => {
  let c = page(plan10(), { list: [wk("t2", day(2), { inPerson: true }), wk("t4", day(4), { inPerson: true })] });
  pick("Time Away");
  maps.clients.get(TEMPLATES_ID).packages = [{ ...PK, inPerson: false }, PT];
  pick("End Time Away");
  assert.deepStrictEqual([ip("t2"), ip("t4")], [true, true]);
  c = page(plan10(), { list: [wk("t2", day(2), { inPerson: true })] });
  pick("Time Away");
  maps.clients.get(TEMPLATES_ID).packages = [PT];   // her package deleted
  pick("End Time Away");
  assert.strictEqual(ip("t2"), true);
});

test("R2-6: a package picked again the same day keeps the time away as it is now; None, then a package later: the time away goes on", () => {
  const today = day(0);
  const a = plan10({ away: undefined });
  let s1 = planSwitch({ plan: a }, PT, [], today);   // to the Time package
  const onT = { ...s1.plan, away: [{ from: today, at: "2026-12-07T10:00:00.000Z", off: ["t2"] }] };   // Time Away set there
  let back = planSwitch({ plan: onT, planHistory: s1.planHistory }, PK, [], today);
  assert.deepStrictEqual([back.plan.id, back.plan.away], ["pa", [{ from: today, at: "2026-12-07T10:00:00.000Z", off: ["t2"] }]], "(a) set after the first switch: kept");
  const awayA = plan10({ away: [{ from: today }] });
  s1 = planSwitch({ plan: awayA }, PT, [], today);
  const ended = { ...s1.plan }; delete ended.away;   // End Time Away there (begun today: as if never set)
  back = planSwitch({ plan: ended, planHistory: s1.planHistory }, PK, [], today);
  assert.deepStrictEqual([back.plan.id, back.plan.away], ["pa", undefined], "(b) ended since: not back");
  const none = planSwitch({ plan: plan10({ away: [{ from: day(-3) }] }) }, null, [], day(-1));
  const later = planSwitch({ plan: none.plan, planHistory: none.planHistory }, PK, [], today);
  assert.deepStrictEqual(later.plan.away, [{ from: day(-3) }], "(c) None, then a package on a later day: she is still away");
  const weeks = plan10({ startedOn: day(-60), away: [{ from: day(-40), until: day(-20), week: true }] }), s2 = planSwitch({ plan: weeks }, PT, [], today), again = planSwitch({ plan: s2.plan, planHistory: s2.planHistory }, PK, [], today);
  assert.strictEqual(planProgress(again.plan, [], today).used, planProgress(weeks, [], today).used, "picked again: its own weeks over still count");
});

test("R2-8 (round 3, R3-4: no list, no cap): past 500 workouts, End puts every one back, her soonest too", () => {
  const list = Array.from({ length: 520 }, (_, i) => wk("w" + i, day(i + 1), { inPerson: true }));
  page(plan10(), { list });
  pick("Time Away");
  const e = fns.addTraining("c1", null, day(600), true);   // one more, made while she is away
  assert.deepStrictEqual([ip("w0"), ip("w519"), ip(e)], [false, false, false]);
  pick("End Time Away");
  assert.deepStrictEqual([ip("w0"), ip("w19"), ip("w519"), ip(e)], [true, true, true, true]);
});

test("his own tap on a workout's In person decides it: off the time away's list, never switched back for him (round 2)", () => {
  const c = page(plan10(), { list: [wk("t5", day(5), { inPerson: true })] });
  planAway(day(3), day(9));
  fns.inPersonTap(maps.trainings.get("t5")); fns.inPersonTap(maps.trainings.get("t5"));   // on, then off again: on her own, his choice
  assert.deepStrictEqual([ip("t5"), maps.trainings.get("t5").awayOff], [false, undefined]);
  fns.moveWorkout("t5", day(12));
  assert.strictEqual(ip("t5"), false, "moved out of its days: still as he set it");
});

test("R2-4: two devices both switch her package before either synced: a carry switch keeps its weeks away (her count stays)", async () => {
  const C = "5a1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", sb = makeSupabase(); stop(); fns.closeAway(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  const P20 = { id: "p20", name: "In-home 20", kind: "sessions", size: 20, inPerson: true };
  sb.seed("ft_clients", TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 999, builtinsAdopted: true, packages: [PK, P20, PT] });
  const P = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4, away: [{ from: day(-40), until: day(-20), week: true }] };
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: P });
  await fns.syncDownNow(); await settle();
  const ipad = planSwitch({ plan: P }, PT, [], day(0));   // the iPad's switch to the Time package, saved first
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: ipad.plan, planHistory: ipad.planHistory });
  const c = maps.clients.get(C), mac = planSwitch(c, P20, [], day(0));   // the Mac's 10 -> 20, going on from the open package
  c.plan = mac.plan; maps.planTouched.add(C); fns.scheduleSave("clients", C);
  await settle();
  const server = sb.tables.ft_clients.get(C).data.plan;
  assert.deepStrictEqual([server.id, planProgress(server, [], day(0)).used], ["p20", 7], "4 counted and 3 weeks away, as before the switch");
  stop();
});

test("on the real page: \"Complete · On hold\" keeps its words together beside the \"…\" (R2-7); End Time Away from the keyboard while on hold: the keyboard's place on Renew (R2-9)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "time-away-probe.mjs"), "r2"], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
  assert.strictEqual(out.error, undefined, out.error);
  assert.deepStrictEqual(out.r2.hold, { w320: true, w375: true }, "\"On\" and \"hold\" on one line at 320 (Text Size 17) and 375 (24)");
  assert.deepStrictEqual(out.r2.focus, { more: false, on: "planRenew" }, "R2-9");
});
