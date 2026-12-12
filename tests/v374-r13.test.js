// v374, check round 13 (M-1 to M-5): the Goals page's Workouts a week sheet closes, and its Set refuses, for a record shut (M-1); what her own
// page had up for her workouts (a day's list, a missed workout's menu, Skip all's question) closes as her record shuts, while what opens on it
// since stays (M-2); the empty workout made for From template is given up as Cancel gives it up (M-3); canPlan runs once per client for a
// drawing, not once per workout (M-4); and a record that shuts or opens drops only its own pages' pictures and the Clients page's (M-5,
// v374-r13-probe.mjs). All fail on the code before round 13. Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };
const MADE = (at) => ({ kind: "child", answer: "made", at, by: "coach" });
const LATE_NO = () => ({ kind: "child", answer: "decline", at: (Y - 2) + "-12-30T03:00:00.000Z", got: Y + "-01-02T17:00:00.000Z", by: "parent", name: "Jane Smith", via: "app", late: true });
const setup = () => {
  app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend });
  maps.clients.set("m1p", { id: "m1p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" });
  maps.clients.set("m1k", { id: "m1k", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", email: "ava@example.com", goalWeek: 3, birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", parent: { id: "m1p" }, choices: { log: [MADE((Y - 3) + "-06-01T18:00:00.000Z")] } });   // open at 13, given the app, no answer (canPlan scans her workouts each time)
  app.set({ view: { name: "client", id: "m1k" } });
  return maps.clients.get("m1k");
};

test("v374 round 13 (M-1): her Workouts a week sheet: Set refuses once her record shut, and the sheet closes", () => {
  try {
    const c = setup(); fns.openGoal();
    assert.ok(fns.goalState(), "(the setup: the sheet up)");
    c.choices.log.push(LATE_NO()); fns.goalPut(5);
    assert.strictEqual(maps.clients.get("m1k").goalWeek, 3, "nothing written");
    c.choices.log.pop(); fns.render(); fns.openGoal(); c.choices.log.push(LATE_NO()); fns.render();
    assert.strictEqual(fns.goalState(), null, "closed by the redraw");
  } finally { quiet(); fns.leaveSettings(); app.reset(); }
});

test("v374 round 13 (M-2): a question up on her page for her workouts closes as her record shuts", async () => {
  try {
    const c = setup(); fns.render();
    const q = fns.askFirst({ title: "Skip 2 missed workouts?", text: "They move to History as skipped.", yes: "Skip all" });
    assert.strictEqual(app.get().asking, true, "(the setup: the question up)");
    c.choices.log.push(LATE_NO()); fns.render();
    assert.strictEqual(await Promise.race([q, new Promise((res) => setTimeout(() => res("still up"), 300))]), false, "closed, unanswered");
  } finally { quiet(); fns.leaveSettings(); app.reset(); }
});

test("v374 round 13 (M-3): From template's new empty workout for her is given up when her record shuts, as Cancel gives it up", () => {
  try {
    const c = setup();
    const id = fns.addTraining("m1k", null, fns.today(), true);
    assert.ok(id && maps.trainings.has(id), "(the setup: an empty workout made here)");
    fns.fromTemplate(maps.trainings.get(id)); assert.deepStrictEqual(fns.choosing(), { pickFor: "m1k", fillFor: id }, "(choosing a template for it)");
    c.choices.log.push(LATE_NO()); fns.render();
    assert.deepStrictEqual([fns.choosing(), maps.trainings.has(id)], [{ pickFor: null, fillFor: null }, false], "given up");
  } finally { quiet(); fns.leaveSettings(); app.reset(); }
});

test("v374 round 13 (M-4): her missed workouts' rows ask whether her records can be used once per drawing, not once per workout", () => {
  try {
    setup();
    for (let k = 0; k < 40; k++) maps.trainings.set("m4w" + k, { id: "m4w" + k, clientId: "m1k", title: "Upper", date: fns.localIso(new Date(Date.now() - (k + 2) * 864e5)), createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, missed: true, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 0, weights: [], repsDone: [] }] });
    fns.render();
    const v0 = maps.trainings.values; let n = 0; maps.trainings.values = function () { n++; return v0.call(this); };
    let rows; try { fns.render(); rows = fns.missedOf("m1k").length; } finally { maps.trainings.values = v0; }
    assert.ok(rows >= 2, "(the setup: her missed workouts listed: " + rows + ")");
    assert.ok(n < 40, "the workouts walked " + n + " times for 40 of hers");
  } finally { quiet(); app.reset(); }
});

test("v374 round 13 (M-5) in the real page (v374-r13-probe.mjs): a parent's Agree for a child drops only her pages' pictures and the Clients page's, never another client's", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r13-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.ok(!P.error, "no probe error: " + P.error);
  assert.deepStrictEqual([P.start.miaCanPlan, P.agreed.miaCanPlan], [false, true], "(the setup: Mia opened by Jane's Agree)");
  assert.deepStrictEqual(P.agreed.shots, ["client/c1/////||"], "Jane's page's picture kept, the Clients page's dropped");
  assert.ok(P.swipeToJanePage.held && /Jane Smith/.test(P.swipeToJanePage.held.text), "the swipe back shows Jane's page");
});
