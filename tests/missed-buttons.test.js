// The owner's ask, 29 Dec 2026: "in missed workout if I open them now I only have the option through button to start the workout ... I want also to be
// able to skip it and reschedule it .. from buttons", then "if we build the buttons ... we dont need those 3 options in 3 dots button do we ?" and "yes
// build it this way", after the picture `.claude/mockups/missed-buttons/`: Reschedule and Skip, two equal grey buttons under Start workout in a missed
// workout's preview, and neither they nor Do it today in its "…". The real page in headless Chrome (missed-buttons-probe.mjs); made-up people only.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (v) => new Promise((done) => execFile(process.execPath, [path.join(here, "missed-buttons-probe.mjs"), v], { encoding: "utf8", timeout: 180000 }, (e, so) => { try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ error: String((e && e.message) || so || "no answer").slice(0, 600) }); } }));
const views = await Promise.all([["the client's app", "client"], ["Coach view", "coach"], ["Client view", "cview"]].map(async ([who, v]) => [who, await run(v), v !== "client"]));
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 0.6, msg + ": " + a + ", want " + b);
const OWN = ["Copy Workout", "Save as Template", "!Delete Workout"];
const each = (fn) => { for (const [who, o, coach] of views) { assert.ok(!o.error, who + ": " + o.error); fn(who, o, coach); } };

test("a missed workout's preview: Start workout, and under it Reschedule and Skip, two equal grey buttons 8 apart; every other workout's has its one button where it was", () => each((who, o) => {
  const m = o.states.miss, say = who + ": " + JSON.stringify(m); assert.deepStrictEqual([m.state, m.goWords], ["miss", "Start Workout"], say); assert.ok(m.move && m.skip, say);
  near(m.move.w, m.skip.w, say); near(m.move.y, m.skip.y, say); near(m.skip.x - m.move.r, 8, say); near(m.move.x, m.go.x, say); near(m.skip.r, m.go.r, say); near(m.move.y - m.go.b, 18, say); near(m.move.h, 50, say); near(m.sheet.b - m.move.b, 16, say);
  for (const k of ["today", "next", "done"]) { const x = o.states[k]; assert.deepStrictEqual([x.move, x.skip], [null, null], who + ", " + k); near(x.sheet.b - x.go.b, 16, who + ", " + k); }
}));

test("one missed with a set logged: Reschedule alone, the whole row wide, no Skip (as everywhere)", () => each((who, o) => {
  const b = o.states.begun, say = who + ": " + JSON.stringify(b); assert.deepStrictEqual([b.state, b.goWords, b.skip], ["miss", "Continue Workout", null], say); near(b.move.w, b.go.w, say);
}));

test("its \"…\": no Do it today, Reschedule or Skip; the client's is not there at all, the coach's keeps Copy workout, Save as template and Delete workout; a workout still to do keeps its own rows", () => each((who, o, coach) => {
  for (const k of ["miss", "begun"]) assert.deepStrictEqual([o.states[k].items, o.states[k].dots], [coach ? OWN : [], coach], who + ", " + k);
  for (const k of ["today", "next"]) assert.deepStrictEqual([o.states[k].items, o.states[k].dots], [["Reschedule", "Add Time", "Skip", ...(coach ? OWN : [])], true], who + ", " + k);
}));

test("Reschedule opens the days over the preview, today among them; today picked, the workout is today's, the two buttons gone and its \"…\" back", () => each((who, o) => {
  assert.deepStrictEqual([o.days.days, o.days.asks, o.days.on, o.todayFree], [true, false, "miss", true], who);
  assert.deepStrictEqual([o.moved.date, o.moved.days, o.moved.on, o.moved.move, o.moved.skip, o.moved.dots], [true, false, "miss", null, null, true], who);
}));

test("Skip asks first: nothing skipped yet, Cancel leaves it as it was; Skip workout skips it and goes on to the next workout", () => each((who, o) => {
  assert.deepStrictEqual([o.ask.asks, o.ask.skipped], [true, false], who); assert.deepStrictEqual([o.kept.asks, o.kept.skipped, o.kept.on, !!o.kept.skip], [false, false, "miss", true], who);
  assert.deepStrictEqual([o.skipped.skipped, o.skipped.asks, o.skipped.on], [true, false, "miss2"], who);
}));

test("Start workout and a set logged make it today's, in progress: what Do it today was for", () => each((who, o) => assert.deepStrictEqual(o.started, { view: "training", id: "miss", sets: 1, state: "going" }, who)));

test("sliding between a missed workout and today's: the pages that slide end where the list ends, never over the buttons, and a list left at its end does not jump", () => each((who, o) => {
  for (const [k, on] of [["toToday", "today"], ["toMissed", "miss2"], ["endToToday", "today"], ["endToMissed", "miss2"]]) { const s = o.slides[k], say = who + ", " + k + ": " + JSON.stringify(s); assert.deepStrictEqual([s.pages, s.off, s.left, s.on], [2, [0, 0], 0, on], say); near(s.goTop, 18, say); if (/^end/.test(k)) near(s.jump, 0, say); }
  assert.strictEqual(o.focus, "pvBox", who + ": a keyboard's place on Skip goes to the card itself, as at its opening");
}));

test("midnight goes by with today's open: a tap on its \"…\", before the minute's redraw, brings the missed one's two buttons, and the client's \"…\" goes (it stood there and did nothing)", () => each((who, o, coach) => {
  const m = o.midnight, say = who + ": " + JSON.stringify(m); assert.deepStrictEqual([m.before, m.now], [[false, true], "miss"], say);
  assert.deepStrictEqual([!!m.after.move, !!m.after.skip, m.after.dots], [true, true, coach], say); if (m.menu.length || !coach) assert.deepStrictEqual(m.menu, coach ? OWN.map((w) => w.replace("!", "")) : [], say);
}));

test("a keyboard's Return, held down or pressed twice: today picked in the days, the workout is today's and is not started; the days' X closes them once and gives Reschedule its place back; Skip only asks", () => each((who, o) => {
  assert.strictEqual(o.byKey.days, true, who); assert.deepStrictEqual([o.heldX.days, o.heldX.on, o.heldX.focus], [false, "miss", "pvMissMove"], who);
  assert.deepStrictEqual([o.heldDay.view, o.heldDay.on, o.heldDay.date, o.heldDay.days, o.heldDay.focus], ["client", "miss", true, false, "pvBox"], who + ": " + JSON.stringify(o.heldDay));
  assert.deepStrictEqual([o.twiceDay.view, o.twiceDay.on, o.twiceDay.date, o.twiceDay.days], ["client", "miss2", true, false], who + ": " + JSON.stringify(o.twiceDay));
  assert.deepStrictEqual([o.heldSkip.asks, o.heldSkip.skipped, o.heldSkip.on], [true, false, "miss"], who + ": " + JSON.stringify(o.heldSkip));
}));

test("a slow double press on the question's Skip workout: its second does not start the workout that came into place; a press later on does", () => each((who, o) => {
  assert.ok(o.slow.ms >= 350 && o.slow.ms < 550, who + ": the second press " + Math.round(o.slow.ms) + " ms after the first"); assert.deepStrictEqual([o.slow.view, o.slow.on, o.slow.skipped], ["client", "miss2", true], who);
  assert.deepStrictEqual([o.later.view, o.later.skipped], ["training", true], who + ": " + JSON.stringify(o.later));
}));

test("narrow phones and the larger Text Sizes: the words whole, side by side where they fit, else one above the other, all on the card", () => each((who, o) => {
  for (const [k, f] of Object.entries(o.fit)) { const say = who + ", " + k + ": " + JSON.stringify(f), a = f.pvMissMove, b = f.pvMissSkip; assert.strictEqual(f.over, false, say); assert.ok(b.b <= f.pvBox.b + 0.5 && a.x >= 15.5 && b.r <= f.pvBox.r - 15.5, say); if (Math.abs(a.y - b.y) > 1) { near(a.w, f.pvGo.w, say); near(b.w, f.pvGo.w, say); near(b.y - a.b, 8, say); } }
  near(o.fit["320 16"].pvMissMove.y, o.fit["320 16"].pvMissSkip.y, who);
}));
