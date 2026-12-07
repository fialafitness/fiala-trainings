// v361's check round 1 (Time Away, step 2 of the packages): each finding with a test that fails on the build before its fix
// (checks-v316/v361/findings-r1/R1.txt). The look on the real page: time-away-probe.mjs's r1 step. Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { awayWeeks, planProgress, sessionsTotal, planSwitch, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const here = path.dirname(fileURLToPath(import.meta.url));
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const PK = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true };
const plan10 = (extra = {}) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4, ...extra });
const row = (id, extra = {}) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const wk = (id, date, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r" + id)], ...extra });
function page(plan, { packages = [PK], list = [] } = {}) {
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

test("R1-1: End Time Away puts In person back only where the time away took it off (and on a workout made while she was away): one he had set on her own stays so", () => {
  const c = page(plan10(), { list: [wk("t1", day(3)), wk("t2", day(4), { inPerson: true }), wk("t3", day(40))] });
  pick("Time Away");
  assert.deepStrictEqual([ip("t1"), ip("t2"), ip("t3")], [false, false, false]);
  const made = fns.addTraining("c1", null, day(5), true);   // made while she is away: starts off
  assert.strictEqual(ip(made), false);
  pick("End Time Away");
  assert.deepStrictEqual([ip("t1"), ip("t2"), ip("t3"), ip(made)], [false, true, false, true], "his on-her-own workouts stay on her own; the one it switched, and the one made while away, go back");
  assert.strictEqual(c.plan.away, undefined);
  const d = page(plan10(), { list: [wk("u1", day(2)), wk("u2", day(3), { inPerson: true })] });   // Plan Time Away, a week
  pick("Plan Time Away"); $("awEnds").value = "1"; fns.awPaint(); fns.awSave(tap); pick("End Time Away");
  assert.deepStrictEqual([ip("u1"), ip("u2"), d.plan.away], [false, true, undefined]);
});

test("R1-11: a workout with a set logged is trained already: Time Away leaves today's session in person, and End leaves her own logged workout on her own", () => {
  page(plan10(), { list: [wk("t1", day(0), { inPerson: true, rows: [row("a", { setsDone: 3, done: true, repsDone: ["8", "8", "8"], weights: ["100", "100", "100"] })] }), wk("t2", day(2), { inPerson: true })] });
  pick("Time Away");
  assert.deepStrictEqual([ip("t1"), ip("t2")], [true, false], "today's session, trained in person but not finished yet, still counts");
  maps.trainings.get("t2").rows = [row("b", { setsDone: 1, repsDone: ["8"], weights: ["50"] })];   // she logged a set on her own while away
  pick("End Time Away");
  assert.strictEqual(ip("t2"), false, "trained on her own: it stays so");
});

test("R1-2: on hold while away (a Pause package used up by her weeks away): the \"…\" stays beside Renew with End Time Away alone", () => {
  const c = page(plan10({ adjust: 7, whenDone: "pause", packs: 1, away: [{ from: day(-27), week: true }] }));
  assert.deepStrictEqual([!$("planRenew").hidden, !$("planMore").hidden], [true, true]);
  assert.deepStrictEqual(items().map((it) => it.label), ["End Time Away"]);
  pick("End Time Away");
  assert.deepStrictEqual([c.plan.away, !$("planMore").hidden], [[{ from: day(-27), until: day(-1), week: true }], false], "ended; on hold with no time away: Renew alone, as before");
});

test("R1-3: a time away never overlaps one already over (one a sync brought while the sheet was up); and a day two time aways hold counts once", () => {
  const c = page(plan10());
  pick("Plan Time Away"); fns.awSet({ from: day(-12) }); $("awUses").value = "week"; fns.awPaint();
  c.plan = { ...c.plan, away: [{ from: day(-20), until: day(-1), week: true }] };   // his iPad's, synced meanwhile
  fns.awSave(tap);
  assert.deepStrictEqual(c.plan.away.map((a) => a.from), [day(-20), day(0)], "it starts the day after the one over");
  assert.deepStrictEqual(awayWeeks({ startedOn: day(-60), away: [{ from: day(-20), until: day(-1), week: true }, { from: day(-12), week: true }] }, day(0)), [day(-20), day(-13), day(-6)], "overlapping (a merge): each day once");
});

test("R1-6, R1-7: an empty workout filled from a template onto a day away starts off; a package with In person off by default switches nothing, its copies neither", () => {
  page(plan10({ away: [{ from: day(3), until: day(9) }] }), { list: [wk("e", day(0), { inPerson: true, rows: [] })] });
  const T = (id) => ({ id, title: "Workout " + id, rows: [row("x" + id)] });
  fns.useWeek([T("A"), T("B"), T("C")], "c1", day(4), "e");
  const days = [...maps.trainings.values()].filter((t) => t.clientId === "c1").sort((a, b) => a.date.localeCompare(b.date)).map((t) => [t.date, !!t.inPerson]);
  assert.deepStrictEqual(days, [[day(4), false], [day(5), false], [day(6), false]], "Use all from an empty workout: every day away off, the first too");
  page(plan10({ away: [{ from: day(0) }] }), { packages: [{ ...PK, inPerson: false }] });
  const copy = fns.addTraining("c1", { title: "Copy", rows: [], inPerson: true }, day(3), true);
  assert.strictEqual(ip(copy), true, "nothing switches for such a package");
});

test("R1-8: a package left (on record) counts its weeks away up to the day it was left, never on after it", () => {
  const list = [0, 1, 2].map((i) => wk("f" + i, day(-80 + i), { inPerson: true, completedAt: new Date(day(-80 + i) + "T15:00:00").toISOString() }));
  const old = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-90), adjust: 0, away: [{ from: day(-70), week: true }] };
  const sw = planSwitch({ plan: old }, { id: "pm", name: "Month", kind: "monthly" }, list, day(-60));
  assert.strictEqual(sw.planHistory[0].endedOn, day(-60));
  assert.deepStrictEqual(awayWeeks(sw.planHistory[0], day(0)), [day(-70), day(-63)], "two weeks began before it was left");
  assert.strictEqual(sessionsTotal({ plan: sw.plan, planHistory: sw.planHistory }, list, day(0)).n, 5, "3 sessions and 2 weeks, today and next week alike");
  assert.strictEqual(planProgress(old, list, day(0)).used, 3 + 11, "(her open plan itself still counts every week: only a plan left stops)");
});

test("R1-9: two devices, a package switch on one and Time Away on the other, before either synced: the switch and the time away both stand, either way round", async () => {
  const C = "5a1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", W = "7c2a1b3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d";
  const setup = async () => {
    const sb = makeSupabase(); stop(); fns.closeAway(); app.reset(); localStorage.clear(); fns.leaveSettings();
    app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
    sb.seed("ft_clients", TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 999, builtinsAdopted: true, packages: [PK, { id: "p20", name: "In-home 20", kind: "sessions", size: 20, inPerson: true }] });
    const P = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4 };
    sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: P });
    sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(3), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson: true, rows: [row("r1")] }, { client_id: C });
    await fns.syncDownNow(); await settle();
    return { sb, P };
  };
  { const { sb, P } = await setup();   // the Mac's Time Away; the iPad's switch to 20 lands first
    fns.planMenuItems(maps.clients.get(C)).find((it) => it.label === "Time Away").onPick(tap);
    const sw = planSwitch({ plan: P }, { id: "p20", name: "In-home 20", kind: "sessions", size: 20 }, [], day(0));
    sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: sw.plan });
    await settle();
    const server = sb.tables.ft_clients.get(C).data.plan;
    assert.deepStrictEqual([server.id, (server.away || []).map((a) => a.from), sb.tables.ft_trainings.get(W).data.inPerson], ["p20", [day(0)], undefined], "the iPad's package, the Mac's time away (her workout off with it)");
  }
  { const { sb, P } = await setup();   // the iPad's Time Away lands first; the Mac switches to 20
    sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: { ...P, away: [{ from: day(0), at: "2026-12-07T15:00:00.000Z", off: [W] }] } });
    const c = maps.clients.get(C), sw = planSwitch(c, { id: "p20", name: "In-home 20", kind: "sessions", size: 20 }, [], day(0));
    c.plan = sw.plan; maps.planTouched.add(C); fns.scheduleSave("clients", C);
    await settle();
    const server = sb.tables.ft_clients.get(C).data.plan;
    assert.deepStrictEqual([server.id, (server.away || []).map((a) => a.from)], ["p20", [day(0)]], "the Mac's package, the iPad's time away");
  }
  stop();
});

test("on the real page: the day pills as wide as their day (and under their label when the row has no room), the pop-ups' keyboard ring, the pop on an \"Active\" 4-week card (R1-4, R1-5, R1-10)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "time-away-probe.mjs"), "r1"], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
  assert.strictEqual(out.error, undefined, out.error);
  assert.deepStrictEqual(out.r1.pill, { fits: true, inRow: true, big: { fits: true, inRow: true, apart: true } }, "R1-4: \"Tue, Jan 5, 2027\" in its pill; at Text Size 28 on a 320 phone under its label, inside the card");
  assert.deepStrictEqual(out.r1.ring, { ends: true, uses: true }, "R1-5: Tab onto Ends or Uses rings it");
  assert.strictEqual(out.r1.activePop, true, "R1-10: on an \"Active\" 4-week card the plane pops in too");
});
