// v361's check round 3 (Time Away): each finding with a test that fails on the build before its fix (checks-v316/v361/findings-r3/R3.txt).
// Round 3's fix for R3-1 moved what a time away took In person off from a list on her plan onto each workout (awayOff). Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { planSwitch, planProgress, TEMPLATES_ID } from "../app/model.js";
import { ui } from "../app/state.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const PK = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true };
const PT = { id: "pt", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true };
const plan10 = (extra = {}) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4, ...extra });
const row = (id, extra = {}) => ({ id, label: "1", name: "Back Squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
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
const pick = (label) => fns.planMenuItems(maps.clients.get("c1")).find((it) => it.label === label).onPick(tap);
const ip = (id) => !!maps.trainings.get(id).inPerson;
const planAway = (from, until) => { pick("Plan Time Away"); fns.awSet({ from, until }); $("awEnds").value = "date"; fns.awPaint(); fns.awSave(tap); };

test("R3-1: what a time away took In person off is marked on each workout, never written on her plan: his move (or a sync's pass) leaves her plan alone, so an End Time Away made on his other device stands", async () => {
  const C = "5a1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", W = "7c2a1b3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d", sb = makeSupabase(); stop(); fns.closeAway(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  sb.seed("ft_clients", TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 999, builtinsAdopted: true, packages: [PK] });
  const P = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4 };
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", plan: P });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(2), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson: true, rows: [row("r1")] }, { client_id: C });
  await fns.syncDownNow(); await settle();
  fns.planMenuItems(maps.clients.get(C)).find((it) => it.label === "Plan Time Away").onPick(tap); fns.awSet({ from: day(-3), until: day(6) }); $("awEnds").value = "date"; fns.awPaint(); fns.awSave(tap);   // the Mac: days -3 to 6
  await settle();
  assert.strictEqual(sb.tables.ft_trainings.get(W).data.inPerson, undefined, "her workout off with it");
  const srv = sb.tables.ft_clients.get(C).data;
  sb.seed("ft_clients", C, { ...srv, plan: { ...srv.plan, away: [{ from: day(-3), until: day(-1) }] } });   // his iPad's End Time Away, saved
  fns.moveWorkout(W, day(9));   // the Mac, not synced since: moves her workout out of its days
  assert.strictEqual(maps.planTouched.has(C), false, "nothing written on her plan");
  await settle();
  assert.deepStrictEqual(sb.tables.ft_clients.get(C).data.plan.away, [{ from: day(-3), until: day(-1) }], "the iPad's End stands");
  assert.strictEqual(sb.tables.ft_trainings.get(W).data.inPerson, true, "and her workout is In person again");
  stop();
});

test("R3-2: a package picked again the same day keeps the weeks away it used, when the time away was ended meanwhile on the package left", () => {
  const today = day(0), a = plan10({ adjust: 4, away: [{ from: day(-12), week: true }] }), used = planProgress(a, [], today).used;
  const s1 = planSwitch({ plan: a }, PT, [], today);
  const ended = { ...s1.plan, away: [{ from: day(-12), until: day(-1), week: true }] };   // End Time Away there
  const back = planSwitch({ plan: ended, planHistory: s1.planHistory }, PK, [], today);
  assert.deepStrictEqual([used, planProgress(back.plan, [], today).used, back.plan.away], [6, 6, [{ from: day(-12), until: day(-1), week: true }]]);
});

test("R3-3: his own tap decides: a workout made while she was away, set on her own by his tap, stays so after End Time Away", () => {
  page(plan10());
  pick("Time Away");
  const e = fns.addTraining("c1", null, day(3), true);
  fns.inPersonTap(maps.trainings.get(e)); fns.inPersonTap(maps.trainings.get(e));   // on, then off: on her own, his choice
  pick("End Time Away");
  assert.strictEqual(ip(e), false);
});

test("R3-5: a workout skipped or finished keeps its mark: after an Undo, a move out of the time away's days (or End) still puts In person back", () => {
  const c = page(plan10(), { list: [wk("t5", day(5), { inPerson: true }), wk("t6", day(6), { inPerson: true })] });
  planAway(day(3), day(9));
  const t5 = maps.trainings.get("t5"), t6 = maps.trainings.get("t6");
  t5.skippedAt = new Date().toISOString(); t6.completedAt = new Date().toISOString();
  fns.awayKeep(c);   // a sync's pass
  delete t5.skippedAt; t6.completedAt = null;   // Undo, both
  fns.moveWorkout("t5", day(12));
  assert.strictEqual(ip("t5"), true, "skipped, Undo, moved after it: back");
  pick("Cancel Time Away");
  assert.strictEqual(ip("t6"), true, "finished, Undo, Cancel: back");
});

test("(v418) In person never comes back on the workout on screen under the hand: a box on its cards typed in, words picked in a name, a question up; a finger down on it; a name only tapped, which nobody can type in there, holds nothing", () => {
  const rows = $("rows"), wasIn = rows.contains, wasEl = document.activeElement, wasHand = ui.handOn, box = (o) => ({ tagName: "TEXTAREA", readOnly: true, selectionStart: 2, selectionEnd: 2, blur() {}, ...o });
  try {
    for (const [what, el, asking, back] of [["nothing in hand", null, false, true], ["a name tapped", box(), false, true], ["words picked in it", box({ selectionStart: 0 }), false, false], ["a box typed in", box({ tagName: "INPUT", readOnly: false }), false, false], ["a question up", null, true, false], ["a finger down", null, false, false]]) {
      const c = page(plan10({ away: [{ from: day(-5), until: day(-1) }] }), { list: [wk("t5", day(2), { awayOff: true }), wk("t6", day(3), { awayOff: true })] });
      app.set({ view: { name: "training", id: "t5" }, asking }); rows.contains = (x) => !!x && x === el; document.activeElement = el; ui.handOn = () => what === "a finger down"; fns.awayKeep(c);
      assert.deepStrictEqual([ip("t5"), ip("t6")], [back, true], what);
    }
  } finally { rows.contains = wasIn; document.activeElement = wasEl; ui.handOn = wasHand; stop(); app.reset(); }
});
test("R3-6: Do it today on a workout off for a time away now over: In person back at once, before he logs a set", () => {
  const c = page(plan10({ away: [{ from: day(-5), until: day(-1) }] }), { list: [wk("t3", day(-3), { awayOff: true })] });
  assert.ok(fns.doToday("t3"));
  assert.deepStrictEqual([maps.trainings.get("t3").date, ip("t3")], [day(0), true]);
  assert.ok(c);
});
