// v365's check round 1 (checks-v316/v365/findings-r1/R1.txt): R1-1, a start made "today" on his device east of Los Angeles past its midnight starts on Los
// Angeles's day (it started on his own, LA's tomorrow, which since v365 closes her app until then); R1-3, her phone east of LA on her start day before LA's:
// "Starts today", her workouts later today; R1-4, a sheet open on her workout closes when her access closes under it. On the real page in headless Chrome
// (v365-r1-probe.mjs, the page's clock Wed Dec 9 2026 noon in Tokyo). R1-5 and R1-2, his pick B (8 Dec 2026, Missed-before-start.jpg): workouts planned for
// the days her app was closed stay hidden from her for good, and are no Missed news for him (in-process). Each fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID, startPlan } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r1-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));

test("R1-1: on his device in Tokyo (Wed there, Tue in Los Angeles) a Time package picked on Plan & Access, Starts > Today on an ended plan and Start over Today start on Los Angeles's day: her app stays open", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.days, { today: "2026-12-09", la: "2026-12-08" }, "the page's clock");
  assert.deepStrictEqual(o.sw, { r: "ok", startedOn: "2026-12-08", foot: "" }, "the Plan pop-up's switch");
  assert.deepStrictEqual(o.today, { r: "ok", startedOn: "2026-12-08", ask: null, foot: "" }, "Starts > Today on an ended plan");
  assert.deepStrictEqual([o.over.ask && o.over.ask.title, /Until then/.test((o.over.ask || {}).text || ""), o.over.startedOn], ["Start over today?", false, "2026-12-08"], "Start over Today: today, as asked");
});

test("R1-3: her phone in Tokyo on her start day before Los Angeles's: still closed (as the server), but it says today, her workouts later today", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.her, { paused: true, title: "Starts today", text: "Your package starts today. Your workouts show here later today.", card: "Starts today" });
});

test("R1-4: her workout open with its Skip sheet up when a later Starts comes by sync: back on her page, the sheet closed with it", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.sheet, { up: true, view: JSON.stringify({ name: "client", id: "c1" }), paused: true, skip: false });
});

const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1], T0 = [fns.today(), laToday()].sort()[0];   // the app's day (the later clock) and the day a start made now gets (the earlier: R1-1)
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
function page(c, { client = false, list = [] } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...P40 }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, ...JSON.parse(JSON.stringify(c)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const w = (id, n, extra = {}) => ({ id, clientId: "c1", title: id, date: day(n), createdAt: new Date(Date.parse(day(-14) + "T10:00:00")).toISOString(), completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name: "Squat", sets: 3, reps: "5", weights: [], repsDone: [], setsDone: 0, done: false, note: "" }], ...extra });

test("R1-5, R1-2 (his pick B): a later Starts keeps on her record the days her app is closed, from the day it was set to its first day; moved, they follow; started today instead, there are none", async () => {
  const c = page({ plan: startPlan({ ...P40 }, day(-60)) });   // ended in the autumn: nothing asked
  const days = () => (c.waits || []).map((w) => ({ from: w.from, to: w.to }));   /* (round 4, R4-1: each also keeps the moment it began, at) */
  await fns.startsTo("c1", "p40", day(3)); assert.deepStrictEqual(days(), [{ from: laToday(), to: day(3) }]);   /* (from Los Angeles's day, the server's) */ const began = c.waits[0].at; assert.ok(Date.parse(began) > 0, "the moment they began");
  await fns.startsTo("c1", "p40", day(5)); assert.deepStrictEqual([days(), c.waits[0].at], [[{ from: laToday(), to: day(5) }], began], "moved: the same days and moment, to the new start");
  await fns.startsTo("c1", "p40", laToday()); assert.strictEqual(c.waits, undefined, "started today after all: no day was closed");
  const d = page({ plan: startPlan({ ...P40 }, day(3)), waits: [{ from: day(-2), to: day(3) }] }), was = d.plan.startedOn;
  d.plan = startPlan({ ...P40 }, laToday()); fns.noteWait(d, was); assert.deepStrictEqual(d.waits, [{ from: day(-2), to: laToday() }], "a start now (the Plan pop-up's switch, Starts > Today): the closed days end today, Los Angeles's");
  stop();
});

test("R1-5, R1-2 (his pick B): on her first day the workouts planned for her closed days, never done, are not in her app; one done then, and a miss from before, are; his Notifications say Missed for the old one only, his own lists keep them all", () => {
  const list = [w("Legs", -2), w("Pull", -1), w("Done one", -2, { completedAt: new Date(Date.parse(day(-2) + "T18:00:00")).toISOString(), completedBy: "client" }), w("Old miss", -6), w("Upper body", 0)];
  const her = { plan: startPlan({ ...P40 }, day(0)), waits: [{ from: day(-3), to: day(0) }] };
  page(her, { client: true, list });
  assert.deepStrictEqual(fns.clientTrainings("c1").map((t) => t.title).sort(), ["Done one", "Old miss", "Upper body"]);
  const c = page(her, { list });
  assert.deepStrictEqual(fns.clientTrainings("c1").map((t) => t.title).sort(), ["Done one", "Legs", "Old miss", "Pull", "Upper body"], "his view: all of them, red to move or delete");
  assert.deepStrictEqual(fns.clientNews(c).others.filter((o) => o.k === "miss").map((o) => o.t.title), ["Old miss"]);
  stop();
});
