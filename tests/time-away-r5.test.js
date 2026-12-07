// v361's check round 5 (Time Away): each finding with a test that fails on the build before its fix (checks-v316/v361/findings-r5/R5.txt).
// Made-up people only.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const PK = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true };
const plan10 = (extra = {}) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 4, ...extra });
const row = (id, extra = {}) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const wk = (id, date, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r" + id)], ...extra });
function page(plan, { list = [] } = {}) {
  stop(); fns.closeAway(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [PK] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const pick = (label) => fns.planMenuItems(maps.clients.get("c1")).find((it) => it.label === label).onPick(tap);
const ip = (id) => !!maps.trainings.get(id).inPerson;

test("R5-1: at a launch the marks the device copy holds count as seen: the launch's own sync puts In person back where no time away holds the day any more", () => {
  page(plan10({ away: [{ from: day(-7), until: day(-1) }] }), { list: [wk("w", day(0), { awayOff: true }), wk("w2", day(3), { awayOff: true })] });
  fns.awaySeed();   // boot, from the device copy
  fns.awayPass();   // the launch's own sync
  assert.deepStrictEqual([ip("w"), ip("w2")], [true, true]);
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8"), boot = src.slice(src.indexOf("  async function boot() {"), src.indexOf("  async function boot() {") + 3000);
  assert.ok(boot.includes("awaySeed();"), "boot seeds it, after the device copy and the queue are in");
});

test("R5-2: his Undo of a skip (or a finish) puts In person back at once; her Undo, brought by a sync, at the first pass after it", () => {
  page(plan10(), { list: [wk("t0", day(0), { inPerson: true })] });
  pick("Time Away");
  fns.setSkipped(true, null, "t0");
  pick("End Time Away");
  assert.deepStrictEqual([ip("t0"), maps.trainings.get("t0").awayOff], [false, true], "skipped: its mark kept");
  fns.setSkipped(false, null, "t0");
  assert.strictEqual(ip("t0"), true, "his Undo: back at once");
  page(plan10(), { list: [wk("t1", day(0), { awayOff: true, skippedAt: "2026-12-07T09:00:00.000Z", skipReason: "Travel" })] });   // her skip, his End done since
  fns.awayPass();   // a sync: noted
  maps.trainings.get("t1").skippedAt = null;   // her Undo in her app, brought by a sync
  fns.awayPass();
  assert.strictEqual(ip("t1"), true, "the first pass after her Undo");
});

test("R6-1 (round 6 took back round 5's R5-3 switch-off): a workout made with no signal and moved by him into her days away stays In person after the signal comes back (his rule: a move into days away does not switch In person)", () => {
  page(plan10({ away: [{ from: day(3), until: day(9) }] }));
  const w = fns.addTraining("c1", null, day(12), true);   // no signal: its save waits; In person (not a day away)
  fns.moveWorkout(w, day(5));   // his Reschedule into her days away: In person kept
  assert.strictEqual(ip(w), true);
  fns.awayPass();   // the signal back: a sync
  assert.deepStrictEqual([ip(w), maps.trainings.get(w).awayOff], [true, undefined]);
  stop();
});
