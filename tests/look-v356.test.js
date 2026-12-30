// v356 (the owner's ask of 6 Dec 2026, "Fix those findings", after the test audit found three fixes that never held; checks-v316/test-gaps):
// History files a workout skipped ahead of its day under today's own workouts (v304's #22: "it files under today, the day it was decided", but
// History's sort kept the workout's own day for the tie, so it stayed above a workout finished today); Plan & Access opened from the plan card on
// her page goes back to her page in one step (his rule since v339, every Back exactly one step: it went to her card, a page never opened on the
// way, and only a second Back reached her page); his own Coach view shows no Resume on a finished workout (v336's check round 2, R2-2: "nor on a
// finished workout's card": her app and his Client view hid it, his own look did not). headless Chrome plays each on the real page
// (look-v356-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v356-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + JSON.stringify(P[k]).slice(0, 400)); return P[k]; };

test("v356 (the test audit; v304's #22 never held): History files a workout skipped ahead of its day under today's own workouts, finished or skipped, and above yesterday's, in This week", () => {
  const h = ok("hist"); assert.strictEqual(h.page.open, "history");
  const at = (t) => h.rows.findIndex((r) => r.title === t), all = h.rows.map((r) => r.title).join(", ");
  for (const t of ["Upper", "Core", "Legs", "Mobility", "Pull"]) assert.ok(at(t) >= 0, t + " listed: " + all);
  for (const a of ["Legs", "Mobility"]) {
    for (const d of ["Upper", "Core"]) assert.ok(at(a) > at(d), a + " (skipped ahead) under today's " + d + ": " + all);
    assert.ok(at(a) < at("Pull"), a + " above yesterday's Pull: " + all);
    assert.deepStrictEqual([h.rows[at(a)].group, h.rows[at(a)].line], ["This Week", "Skipped · Travel"], a);
  }
});

test("v356 (the test audit; his rule since v339, every Back exactly one step): Plan & Access opened from the plan card on her page goes back to her page in one step: the Back circle, the browser's own Back, the home-screen app's swipe from the edge", () => {
  for (const k of ["circle", "browser", "swipe"]) {
    const r = ok(k);
    assert.deepStrictEqual([r.at.page.open, r.at.shown], ["plan", ["vPlanAccess"]], k + ": the plan card opens Plan & Access");
    assert.strictEqual(r.at.label, "Jane Smith", k + ": VoiceOver's Back still names her (her page's title)");
    assert.deepStrictEqual([r.after.page.open, r.after.shown], [false, ["vClient"]], k + ": one Back, her page (it was her card)");
    assert.strictEqual(r.at.backKey, r.after.key, k + ": the swipe's picture is of the page Back lands on");
  }
  assert.strictEqual(P.swipe.moving && P.swipe.moving.on, true, "the swipe ran");
});

test("v356 (the check round; older, from v335): a double tap on the plan card opens Plan & Access, and its second tap does not land on what the page puts under the finger: Access stays Active, the plan's date stays (it paused her, or added 4 weeks, asking nothing)", () => {
  const r = ok("dbl");
  for (const k of ["sessions", "monthly"]) assert.ok(r[k] && !r[k].error, k + ": " + JSON.stringify(r[k]));
  assert.deepStrictEqual([r.sessions.before.paused, r.sessions.after.page, r.sessions.after.paused], [false, "plan", false], "a sessions plan: Plan & Access opens, Access still Active");
  assert.deepStrictEqual([r.monthly.after.page, r.monthly.after.until, r.monthly.after.menu], ["plan", r.monthly.before.until, false], "a monthly plan: Plan & Access opens, its last day as it was, no Ends menu opened under the finger (v364: Ends where +4 weeks was)");
});

test("v356: from her card's own Plan & Access row, Back still goes to her card (one step, as before)", () => {
  const r = ok("fromCard");
  assert.deepStrictEqual([r.at.page.open, r.at.label], ["plan", "Jane Smith"]);
  assert.deepStrictEqual([r.after.page.open, r.after.shown], ["card", ["vClientCard"]]);
});

test("v356: reloaded on Plan & Access opened from her page (an app taken out of memory), it comes back there, and Back still goes to her page", () => {
  const r = ok("reload");
  assert.strictEqual(r.before.page.open, "plan");
  assert.deepStrictEqual([r.after.page.open, r.after.shown], ["plan", ["vPlanAccess"]], "back on Plan & Access");
  assert.deepStrictEqual([r.after.back1.page.open, r.after.back1.shown], [false, ["vClient"]], "one Back, her page");
});

test("v356 (the test audit; v336's R2-2): no Resume on a finished workout in his own Coach view either (the stopped line still says what it did), as in his Client view and her app; a running card keeps it", () => {
  const r = ok("resume"), nb = (x) => "\u2713\u00a0" + x.replace(/ /g, "\u00a0"), LINE = nb("1 of 3 sets") + " \u00b7 Discomfort", FOLDED = [nb("1 of 3 sets"), "Discomfort", nb("2 of 3 sets")];   // (each count one piece, no-break spaces inside: v395's check round 2, D2)   // v395 (the agreed change 2): the one rule's words, a checkmark VoiceOver hears as "Finished early" (was "Finished early · 1 of 3 sets · Discomfort")
  assert.deepStrictEqual(r.coachDone, { look: "coach", line: null, said: FOLDED, resume: false }, "his Coach view, the workout finished: since v395 every card of a finished workout folds to its status lines (Walking lunge's and its reason, Step-up's), and opened it shows its sets, never the stopped exercise's Resume");
  assert.deepStrictEqual(r.coachRun, { look: "coach", line: LINE, said: [LINE], resume: true }, "his Coach view, the card still running: Resume, as v336 made it");
  assert.deepStrictEqual([r.clientViewDone.look, r.clientViewDone.said, r.clientViewDone.resume], ["client", FOLDED, false], "his Client view, finished");
  assert.deepStrictEqual([r.herDone.look, r.herDone.resume], ["client", false], "her app, finished");
});

test("v356: his Resume tapped as her finish lands (a sync under his finger) changes nothing: the exercise stays stopped with its sets and reason, and Resume goes", () => {
  const r = ok("resume");
  assert.strictEqual(r.lateShown, true, "Resume was there on the running card");
  assert.deepStrictEqual(r.late, { done: true, setsDone: 1, reason: "Discomfort", resume: false });
});
