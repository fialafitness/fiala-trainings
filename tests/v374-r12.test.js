// v374, check round 12 (L-1 to L-4; L-5 to L-7 are known limits in CLAUDE.md), after a sweep of 37 surfaces of the coach's app against a record
// his app keeps shut: every page of her records (SHUT_PAGES: History, Workouts, Bests, a lift, her Coaching pages, Goals, Health details, Health
// & safety) is refused and left when the record shuts, by the page's own client, over her workout too (L-1, L-2); a day picker for her workouts,
// a Skip sheet and a template chosen for her go, and the actions refuse (Reschedule, Skip, Skip all, From template's fill, the "Added to" note)
// (L-3); the swipe back's pictures taken while she was open are dropped (L-4, v374-r12-probe.mjs). All fail on the code before round 12.
// Made-up people only.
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
const seeing = (fn) => { const make = document.createElement, cards = document.getElementById("pvCards"), chip = (sel) => (sel === ".chip" ? make("div") : null);
  document.createElement = (tag) => { const e = make(tag); e.kids = []; e.append = (...k) => { e.kids.push(...k); }; e.appendChild = (c) => { e.kids.push(c); return c; }; e.closest = chip; e.querySelector = () => { const c = make("input"); c.closest = chip; return c; }; e.querySelectorAll = (sel) => (sel === ".specs .chip" ? [make("div"), make("div")] : []); return e; };
  cards.replaceChildren = () => {}; try { return fn(); } finally { document.createElement = make; delete cards.replaceChildren; } };   // (as preview.test.js's: the workout page's cards drawn into elements that keep what is put in them)
const setup = () => {
  app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend });
  maps.clients.set("l1p", { id: "l1p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" });
  maps.clients.set("l1k", { id: "l1k", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", email: "ava@example.com", birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", goals: "Run a 5k", health: { limits: "Left knee" }, parent: { id: "l1p" }, choices: { log: [MADE((Y - 3) + "-06-01T18:00:00.000Z")] } });   // open at 13, given the app
  maps.trainings.set("l1w", { id: "l1w", clientId: "l1k", title: "Upper", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 0, weights: [], repsDone: [] }] });
  return maps.clients.get("l1k");
};
const shut = (c) => c.choices.log.push(LATE_NO());

test("v374 round 12 (L-1): a page of hers opened over her workout (Health & safety) leaves when her record shuts, and her workout goes to her page", () => {
  try {
    const c = setup();
    seeing(() => {
      app.set({ view: { name: "training", id: "l1w" } }); fns.render();
      assert.notStrictEqual(fns.showSub("safety", false), false, "(the setup: Health & safety over her workout)");
      shut(c); fns.render();
      assert.deepStrictEqual([fns.settingsPage().open, app.get().view.name, app.get().view.id], [false, "client", "l1k"], "left, to her page");
    });
  } finally { quiet(); fns.leaveSettings(); app.reset(); }
});

test("v374 round 12 (L-2): Goals (and Health details) refuse a shut record and leave one that shuts while open", () => {
  try {
    const c = setup(); app.set({ view: { name: "client", id: "l1k" } });
    assert.notStrictEqual(fns.showSub("goals", "card"), false, "(the setup: her Goals open)");
    shut(c); fns.render();
    assert.strictEqual(fns.settingsPage().open, false, "left");
    assert.deepStrictEqual([fns.showSub("goals", "card"), fns.showSub("health", "card")], [false, false], "refused");
  } finally { quiet(); fns.leaveSettings(); app.reset(); }
});

test("v374 round 12 (L-3): her workouts' actions refuse a shut record (Reschedule, Skip, Skip all, the \"Added to\" note), and a day picker for them closes when it shuts", () => {
  try {
    const c = setup(); app.set({ view: { name: "client", id: "l1k" } });
    fns.openDatePicker({ clientId: "l1k", title: "Move to", onPick: () => {} });
    assert.ok(fns.datePicker(), "(the setup: a day picker for her workout up)");
    shut(c); fns.render();
    assert.strictEqual(fns.datePicker(), null, "the day picker closed");
    const t = maps.trainings.get("l1w"), day = fns.localIso(new Date(Date.now() + 3 * 864e5));
    assert.deepStrictEqual([fns.canSwipeRow(t), fns.moveWorkout("l1w", day)], [false, false], "no Reschedule or Skip from her row");
    fns.setSkipped(true, "", "l1w");
    assert.strictEqual(maps.trainings.get("l1w").skippedAt, null, "no Skip");
    maps.trainings.set("l1m", { ...JSON.parse(JSON.stringify(t)), id: "l1m", date: fns.localIso(new Date(Date.now() - 3 * 864e5)), missed: true }); maps.trainings.set("l1n", { ...JSON.parse(JSON.stringify(t)), id: "l1n", date: fns.localIso(new Date(Date.now() - 4 * 864e5)), missed: true });
    return fns.skipAllMissed().then((r) => {
      assert.strictEqual(r, false, "no Skip all");
      fns.addedOn({ cid: "l1k", line: "Push · Dec 14", id: "l1w" });
      assert.strictEqual(fns.addedState(), null, "no \"Added to\" note for what was refused");
    });
  } finally { quiet(); try { fns.closeDatePicker(); } catch (_) {} fns.leaveSettings(); app.reset(); }
});

test("v374 round 12 (L-4) in the real page (v374-r12-probe.mjs): after her record shuts, the swipe back shows no picture of her workouts or her Today circle", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r12-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.ok(!P.error, "no probe error: " + P.error);
  assert.deepStrictEqual([P.herPage.upper, P.card.page, P.shut.canPlan], [true, "card", false], "(the setup: her page held her workout, then her card, then the record shut)");
  const h1 = P.swipeToHerPage.held || {}, h2 = P.swipeToClients.held || {};
  assert.deepStrictEqual([!!h1.upper, h1.plan || null, !!h2.upper, (h2.pins || []).length], [false, null, false, 0], "no stale picture");
  assert.deepStrictEqual([P.swipeToHerPage.landed.view, P.swipeToHerPage.landed.childCard, P.swipeToClients.landed.view], ["client/c1", true, "clients/"], "the pages themselves right");
});
