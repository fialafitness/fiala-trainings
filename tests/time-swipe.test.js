// The owner's ask, 29 Dec 2026: "now I don't need the preview on the swipe of the workout can we change that to add time as well ? Or just leave skip
// and reschedule"; then "Just make add time and reschedule next to each other ... that makes more sense no ?", and of the button's word, "Maybe it can
// say just time ?". So a workout's swipe is Skip, Time and outermost Reschedule, its buttons and its full swipe what they were, in the client's app
// and in both of the coach's views; the touch and hold as it was. (The preview's "…": time-preview.test.js.) The real page is
// time-swipe-probe.mjs's, in headless Chrome; made-up people only. No scene knows the hour: a first time is the next whole hour, whatever it is.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (args) => new Promise((done) => execFile(process.execPath, [path.join(here, "time-swipe-probe.mjs"), ...args.split(" ")], { encoding: "utf8", timeout: 180000 }, (e, so) => { try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ error: String((e && e.message) || so || "no answer").slice(0, 600) }); } }));
const [swClient, swCoach, swCview, fit, swept] = await Promise.all(["swipe client", "swipe coach", "swipe cview", "fit client", "swept coach"].map(run)), [rowClient, rowCoach, rowCview, twice] = await Promise.all(["row client", "row coach", "row cview", "twice client"].map(run));
const scene = (o) => { assert.ok(o && !o.error, (o && o.error) || "the scene ran"); return o; };
const near = (v, want, room, msg) => assert.ok(typeof v === "number" && Math.abs(v - want) <= room, msg + ": " + v + ", want " + want);
const SWIPES = [["the client's app", swClient], ["Coach view", swCoach], ["Client view", swCview]], ROWS = [["the client's app", rowClient, false], ["Coach view", rowCoach, true], ["Client view", rowCview, true]];
const TEAL = "rgb(0, 96, 114)", GREY = "rgb(72, 72, 74)", PURPLE = "rgb(111, 107, 153)", INK = { Skip: GREY, Time: TEAL, Reschedule: PURPLE };
const ALL = ["Skip", "Time", "Reschedule"], KINDS = {   // each kind of row there is, the list it stands in and what its swipe holds, innermost first
  today: ["todayList", ALL], "today timed": ["todayList", ALL], next: ["nextList", ALL], "next timed": ["nextList", ALL], empty: ["todayList", ALL],
  going: ["todayList", ["Time", "Reschedule"]], "going timed": ["todayList", ["Time", "Reschedule"]],                   // a set logged: no Skip, his rule of 26 Dec
  missed: ["missList", ["Skip", "Reschedule"]], "missed timed": ["missList", ["Skip", "Reschedule"]], "nothing in it": ["todayList", ["Skip", "Reschedule"]],   // a missed row says no time; one with nothing in it keeps none
  ahead: ["todayList", ["Reschedule"]], "missed, a set in it": ["missList", ["Reschedule"]], unfinished: ["partList", ["Reschedule"]],
};

test("the swipe on a workout: Skip, Time and Reschedule from the inside out, Time where Preview was, right beside Reschedule; its word Time, whether the workout has one or not; no Time where the row says none (missed, unfinished, another day's in progress today), no Skip once a set is logged; Preview on none; in the client's app and in both of the coach's views", () => {
  for (const [who, o] of SWIPES) { scene(o); for (const [k, [list, words]] of Object.entries(KINDS)) { const x = o[k], say = who + ", " + k + ": " + JSON.stringify(x);
    assert.deepStrictEqual([x.list, x.swiped, x.acts.map((a) => a.word)], [list, true, words], say); assert.deepStrictEqual(x.acts.map((a) => a.color), words.map((w) => INK[w]), "Skip grey, Time his peacock teal, Reschedule purple; " + say); } }
});

test("its buttons are the size they were and stand where they stood: 61 by 37, 10.33 apart, the outermost 10.67 from the card's edge, each word on one line in the middle of its button; the row stands open just as far as they reach", () => {
  for (const [who, o] of SWIPES) { scene(o); for (const [k, [, words]] of Object.entries(KINDS)) { const x = o[k], A = x.acts, say = who + ", " + k;
    near(x.open, 11.67 + 61 * words.length + 10.33 * (words.length - 1) + 10.67, 0.02, say + ": open"); near(x.row - A[A.length - 1].x - 61, 10.67, 0.05, say + ": from the card's edge");
    A.forEach((a, i) => { assert.deepStrictEqual([a.w, a.h, a.lines, a.seen], [61, 37, 1, 1], say + ", " + a.word); near(a.wx + a.ww / 2, a.x + 30.5, 0.2, say + ", " + a.word + " in the middle"); if (i) near(a.x - A[i - 1].x - 61, 10.33, 0.05, say + ": between two"); }); } }
});

test("on a phone as narrow as 320 and at every Text Size: the words on one line, clear of each other and of the card's edges, the row never pushed quite off; the same with a time and without", () => {
  const F = scene(fit); let n = 0;
  for (const width of [320, 375, 402]) for (const px of [16, 19, 22, 24]) { const k = width + " " + px, x = F[k], A = x.acts, say = k + ": " + JSON.stringify(x); n++;
    const same = (o) => [o.open, o.row, ...o.acts.map((a) => [a.word, a.x, a.w, a.wx, a.ww])]; assert.deepStrictEqual(same(F[k + " timed"]), same(x), "a time changes nothing: " + k); assert.deepStrictEqual(A.map((a) => a.word), ALL, say); assert.ok(A.every((a) => a.lines === 1 && a.w === 61), say);
    A.forEach((a, i) => { if (i) assert.ok(a.wx - (A[i - 1].wx + A[i - 1].ww) >= 4, "clear of the word before it: " + say); }); assert.ok(A[0].wx >= x.row - x.open + 2 && A[2].wx + A[2].ww <= x.row - 2, "inside the open part: " + say); assert.ok(x.row - x.open >= 20, "the row's end still there: " + say); }
  assert.strictEqual(n, 12);
});

test("Time: the row closes and the wheel comes up beside it, at the next whole hour, as Add Time in the touch and hold does; once it is closed the row's line says the time; the same button brings it back to change it, and Remove Time takes it away again; Today, Up next and one in progress", () => {
  for (const [who, o] of ROWS) { scene(o); for (const [k, was, then] of [["today", (t) => "11 exercises", (t) => t + " \u00b7 11 exercises"], ["next", () => null, (t) => t + " \u00b7 11 exercises"], ["going", () => "In Progress, 9 of 34 sets", (t) => "In Progress, " + t + " \u00b7 9 of 34 sets"]]) {
    const x = o[k], say = who + ", " + k + ": " + JSON.stringify(x), t = x.wheel.time; assert.deepStrictEqual([x.open.open, x.open.up, x.was.time], [true, "", ""], say);
    assert.ok(x.hour.includes(t), "the next whole hour (" + x.hour + "): " + say); assert.deepStrictEqual([x.wheel.up, x.wheel.open, x.wheel.preview, x.wheel.days, x.wheel.view], ["wheel", false, "", false, "client"], "the wheel, the row closed, nothing else opened: " + say);
    const w = x.wheel.at, r = x.wheel.row; assert.ok((Math.abs(w.y - r.b - 8) <= 1 || Math.abs(r.t - w.y - w.h - 8) <= 1) && w.x >= 8 && w.x + w.w <= x.wheel.cw - 8, "8 points under its row, or over it, on the screen: " + say);
    if (was()) assert.strictEqual(x.was.line, was(), say); else assert.ok(/^In 2 days \u00b7 11 exercises$/.test(x.was.line), say);
    assert.deepStrictEqual([x.closed.up, x.closed.time, x.closed.line], ["", t, then(x.said)], say); assert.deepStrictEqual([x.again.word, x.again.time, x.behind.acts.map((a) => a.word).join()], ["Time", t, k === "going" ? "Time,Reschedule" : "Skip,Time,Reschedule"], "Time still, now it has one: " + say);
    assert.deepStrictEqual([x.change.up, x.change.time, x.change.open], ["wheel", t, false], "the wheel stands on its own time: " + say); assert.deepStrictEqual([x.removed.up, x.removed.time, x.removed.line], ["", "", x.was.line], "Remove Time: " + say); assert.deepStrictEqual([x.last.open, x.last.word], [true, "Time"], say); } }
});

test("the rest of the row as it was: a full swipe opens Reschedule's days on every row, one with a time too, and sets no time; Skip asks first; Reschedule opens the days; a tap opens the preview; the touch and hold has Reschedule, Add Time, Skip and Preview", () => {
  for (const [who, o, coach] of ROWS) { scene(o); for (const [k, time] of [["today", ""], ["timed", "17:30"], ["missed", ""], ["unfinished", ""]]) assert.deepStrictEqual(o["full " + k], { days: true, up: "", time }, who + ", the full swipe, " + k);
    assert.deepStrictEqual([o.skip, o.resched, o.tap, o.hold], [{ asks: true, skipped: false }, true, "Upper body", ["Reschedule", "Add Time", "Skip", "Preview", ...(coach ? ["Delete"] : [])]], who); }
});

test("another row swiped with the wheel up: the wheel goes as that row begins to move, its time kept and on its own row; the other row's Time works at once, the full swipe's days stand alone and take their first tap; under two fingers on a trackpad the rows hold still while it is up, as before", () => {
  const S = scene(swept), say = JSON.stringify(S), t = S.up.time; assert.deepStrictEqual([S.up.up, S.up.open], ["wheel", false], say); assert.ok(t, say);
  assert.deepStrictEqual([S.half.up, S.half.time, S.other.open, S.other.time], ["", t, true, ""], say); assert.ok(/^\d\d?:\d\d.* \u00b7 11 exercises$/.test(S.half.line), say); assert.deepStrictEqual([S.its.up, S.its.time !== "", S.its.open], ["wheel", true, false], say);
  assert.deepStrictEqual([S.full.up, S.full.days, S.shut.days, S.shut.up], ["", true, false, ""], say); assert.deepStrictEqual([S.pad.up, S.padOther.open], ["wheel", false], say);
});

test("what another device sends with the wheel up at a row: finished, skipped or deleted meanwhile, the wheel goes and the next tap is the page's own; a redraw or another workout leaves it up", () => {
  const S = scene(swept); for (const [k, stays] of [["redraw", true], ["another workout", true], ["finished", false], ["skipped", false], ["deleted", false]]) { const x = S[k], say = k + ": " + JSON.stringify(x);
    assert.deepStrictEqual([x.up.up, x.after.up, x.after.time], ["wheel", stays ? "wheel" : "", k === "deleted" ? null : x.up.time], say); assert.deepStrictEqual([x.tap.up, x.tap.preview], ["", stays ? "" : "Full body"], say); }
});

test("a double tap on Time on the swipe, on Add Time in either menu, on the workout page's own time or on Copy workout's leaves the wheel up, where it lies over the button too (the swipe's on the smallest phone, the page's with the phone on its side): its second tap closes nothing and lands on nothing, however late a busy page hears it; a tap beside the wheel later closes it, as ever", () => {
  const T = scene(twice); for (const gap of [60, 150, 280]) for (const [k, prev] of [["swipe", ""], ["hold", ""], ["preview", "Upper body"]]) { const x = T[gap][k], say = gap + " ms, " + k + ": " + JSON.stringify(x); assert.ok(x.apart !== null && x.apart < 345, "the second tap came in time (a Mac too busy six times over): " + say); assert.deepStrictEqual([x.up, x.preview, x.days, x.view], ["wheel", prev, false, "client"], say); assert.ok(/^\d\d:00$/.test(x.time), say); }
  assert.deepStrictEqual([T.after.up, T.after.preview], ["", "Upper body"], JSON.stringify(T.after));
  { const x = T.busy, say = "a busy page: " + JSON.stringify(x); assert.ok(x.apart !== null && x.apart < 345 && x.late > 150, "the second tap made in time, heard late: " + say); assert.deepStrictEqual([x.up, x.days, T.busyAfter.up], ["wheel", false, ""], say); }
  for (const [k, view] of [["page", "training"], ["copy", "client"]]) { const x = T[k], say = k + ": " + JSON.stringify(x); assert.ok(x.apart !== null && x.apart < 345, "the second tap came in time: " + say); assert.deepStrictEqual([x.up, x.view, x.days], ["wheel", view, k === "copy"], say); }
  assert.strictEqual(T.page.time, "17:30"); assert.ok(/^\d\d?:00 (AM|PM)$/.test(T.copy.word), "Copy Workout's wheel gives its first time: " + JSON.stringify(T.copy));
  { const x = T.gone, say = "finished on another device a moment before: " + JSON.stringify(x); assert.ok(x.apart !== null && x.apart < 345, "the second tap in time: " + say); assert.deepStrictEqual([x.up, x.preview, x.view], ["", "", "client"], "no wheel, and nothing opened by the second tap: " + say); }
  { const x = T.small, say = "320 x 568, the row in the middle of the screen, the swipe's Time: " + JSON.stringify(x); assert.ok(x.over && x.row === 262 && x.twice.apart !== null && x.twice.apart < 345, "the wheel lies over the button, the second tap in time: " + say); assert.deepStrictEqual([x.twice.up, x.twice.time], ["wheel", "17:30"], "no number picked by the second tap: " + say); assert.deepStrictEqual([x.then.up, x.then.time === "17:30"], ["wheel", false], "a tap there later picks one: " + say); }
  for (const k of ["side 667", "side 812"]) { const x = T[k], say = k + ", the workout page's own time: " + JSON.stringify(x); assert.ok(x.over && x.twice.apart !== null && x.twice.apart < 345, "the wheel lies over it, the second tap in time: " + say); assert.deepStrictEqual([x.twice.up, x.twice.time, x.twice.view], ["wheel", "17:30", "training"], "no number picked by the second tap: " + say); assert.deepStrictEqual([x.then.up, x.then.time === "17:30"], ["wheel", false], "a tap there later picks one: " + say); }
});
