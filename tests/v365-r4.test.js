// v365's check round 4 (checks-v316/v365/findings-r4/R4.txt), on his pick B: R4-1, a skip is read against the moment her closed days began (their `at`), not
// their first day (his skip right after he set her later start, and hers made before it on a phone east of Los Angeles, were told apart wrongly); R4-2,
// 120 of them kept, not 12 (the 13th brought the first one's workouts back); R4-3, his own report copy (with his notes) keeps the workouts of those days, as
// his Progress, hers leaves them out; R4-4, a set once completed keeps a workout hers (Mark not done left it hidden again), and a workout page she opened
// herself is never closed under her by those days (only one put back at a launch); R4-5, an open preview closes with her page (v365-r4-probe.mjs, Chrome).
// Each fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID, startPlan, validateBackup } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n, h = 10) => new Date(Date.parse(day(n) + "T" + String(h).padStart(2, "0") + ":00:00")).toISOString();
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
const row = (id, extra = {}) => ({ id, label: "1", name: "Push-up", sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const w = (id, n, extra = {}, rx = {}) => ({ id, clientId: "c1", title: id, date: day(n), createdAt: at(-20), completedAt: null, skippedAt: null, rows: [row("r" + id, rx)], ...extra });
function page(c, { client = false, list = [], view = null } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...P40 }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, ...JSON.parse(JSON.stringify(c)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: view || { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const herList = () => fns.clientTrainings("c1").map((t) => t.title).sort();

test("R4-1: a skip is read against the moment her closed days began: his skip an hour after he set her later start keeps it from her; hers an hour before stays hers, even on a later day by her clock", () => {
  const set = at(0, 9);   // he set her start to three days on, today at 9
  page({ plan: startPlan({ ...P40 }, day(3)), waits: [{ from: day(0), to: day(3), at: set }] }, { client: true, list: [w("His skip", 1, { skippedAt: at(0, 10) }), w("Her skip", 2, { skippedAt: at(0, 8) })] });
  assert.deepStrictEqual(herList(), ["Her skip"]);
  page({ plan: startPlan({ ...P40 }, day(3)), waits: [{ from: day(-1), to: day(3), at: at(0, 2) }] }, { client: true, list: [w("Her skip past midnight", 1, { skippedAt: at(0, 1) })] });
  assert.deepStrictEqual(herList(), ["Her skip past midnight"], "her phone's day was past their first day, the moment before");
  stop();
});

test("R4-1, R4-2: a later start writes the moment with her closed days; 120 of them are kept, not 12, and a backup with more than 12 is still a backup", async () => {
  const twelve = Array.from({ length: 12 }, (_, k) => ({ from: day(-400 + 30 * k), to: day(-397 + 30 * k), at: at(-400 + 30 * k) }));
  const c = page({ plan: startPlan({ ...P40 }, day(-60)), waits: twelve });
  await fns.startsTo("c1", "p40", day(4));
  assert.strictEqual(c.waits.length, 13); assert.deepStrictEqual([c.waits[0].from, c.waits[12].to, typeof c.waits[12].at], [day(-400), day(4), "string"]);
  const U = "1b4e28ba-2fa1-41d2-883f-0016d3cca471", file = { app: "fiala-trainings", clients: { [U]: { id: U, name: "Jane Smith", waits: c.waits } }, trainings: {} };
  assert.doesNotThrow(() => validateBackup(file, () => false));
  stop();
});

test("R4-3: his report copy with his notes keeps the workouts of her closed days (as his Progress); the copy she can be sent leaves them out", () => {
  const c = page({ plan: startPlan({ ...P40 }, day(-2)), waits: [{ from: day(-6), to: day(-2), at: at(-6) }] }, { list: [w("Wed legs", -5), w("Sat full body", -2, { completedAt: at(-2, 18), completedBy: "client" }, { setsDone: 3, done: true, weights: ["", "", ""], repsDone: ["10", "10", "10"] })] });
  const pdf = (opts) => [...new Set([day(-5).slice(0, 7), day(-2).slice(0, 7)])].map((m) => Buffer.from(fns.buildReport(m, null, c, opts).bytes).toString("latin1")).join("\n");
  assert.deepStrictEqual([pdf({ notes: true }).includes("Wed legs"), pdf({ notes: false }).includes("Wed legs"), pdf().includes("Wed legs")], [true, false, false]);
  stop();
});

test("R4-4: a set once completed keeps a workout of her closed days hers after Mark not done", () => {
  page({ plan: startPlan({ ...P40 }, day(-2)), waits: [{ from: day(-6), to: day(-2), at: at(-6) }] }, { client: true, list: [w("Set undone", -5, {}, { loggedAt: at(-5, 9) }), w("Plain", -4)] });
  assert.deepStrictEqual(herList(), ["Set undone"]);
  stop();
});

test("R4-5, R4-4: her app on her page with a workout's preview open when his later Starts comes by sync: the preview closes with her page; a workout page she opened stays when her skip is undone (headless Chrome)", () => {
  const o = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r4-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop());
  assert.ok(!o.error, o.error);
  assert.deepStrictEqual([o.before, o.after], [{ pv: true, shown: true }, { pv: false, shown: false, paused: true }]);
  assert.deepStrictEqual(o.opened, { before: { name: "training", id: "t1" }, after: { name: "training", id: "t1" } }, "R4-4: a page she opened herself is not closed under her when her skip is undone");
});
