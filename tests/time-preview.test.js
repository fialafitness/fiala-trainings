// The owner's ask, 29 Dec 2026: "can I have add time from the ... button in preview", after the picture `.claude/mockups/time-preview-swipe/`: Add Time
// (Change Time once the workout has one) in the preview's "…", right under Reschedule, in the client's app and in both of the coach's views, opening
// the app's one wheel for a workout's time under the day line, which says the time as it turns. (The swipe's Time: time-swipe.test.js.) The real
// page is time-swipe-probe.mjs's, in headless Chrome; made-up people only. No scene knows the hour: a first time is the next whole hour, whatever it is.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (args) => new Promise((done) => execFile(process.execPath, [path.join(here, "time-swipe-probe.mjs"), ...args.split(" ")], { encoding: "utf8", timeout: 180000 }, (e, so) => { try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ error: String((e && e.message) || so || "no answer").slice(0, 600) }); } }));
const [dotsClient, dotsCoach, dotsCview, mac] = await Promise.all(["dots client", "dots coach", "dots cview", "mac coach"].map(run)), [wheelClient, wheelCoach, waysClient, waysCoach] = await Promise.all(["wheel client", "wheel coach", "ways client", "ways coach"].map(run));
const [smallClient, smallCoach, underClient, underCoach, told] = await Promise.all(["small client", "small coach", "under client", "under coach", "told client"].map(run));
const [alertClient, alertCoach] = await Promise.all(["alert client", "alert coach"].map(run));
const scene = (o) => { assert.ok(o && !o.error, (o && o.error) || "the scene ran"); return o; };
const near = (v, want, room, msg) => assert.ok(typeof v === "number" && Math.abs(v - want) <= room, msg + ": " + v + ", want " + want);
const TEAL = "rgb(0, 96, 114)", ALL = ["Skip", "Time", "Reschedule"];

const MENU = { today: "Add", "today timed": "Change", next: "Add", "next timed": "Change", going: "Add", "going timed": "Change", ahead: "Add", empty: "Add" };
test("the preview's \u2026: Add Time right under Reschedule, before Skip, Change Time once the workout has one, wherever its day line says a time; none on a missed, an unfinished, a finished or a skipped one, nor on one with nothing in it; the client's three rows, and the coach's own after them, as they were", () => {
  for (const [who, o, coach] of [["the client's app", dotsClient, false], ["Coach view", dotsCoach, true], ["Client view", dotsCview, true]]) { scene(o); const own = coach ? ["Copy workout", "Save as template"] : [], del = coach ? ["Delete workout"] : [];
    for (const [k, w] of Object.entries(MENU)) { const begun = /going|ahead/.test(k), say = who + ", " + k + ": " + JSON.stringify(o[k]); assert.deepStrictEqual(o[k].items, ["Reschedule", w + " Time", ...(begun ? [] : ["Skip"]), ...own, ...del], say); assert.strictEqual(/\d\d? ?[AP]M$|\d\d:\d\d$/.test(o[k].day), w === "Change", "its line says a time, or none: " + say); }
    for (const [k, rows] of [["missed", ["Do it today", "Reschedule", "Skip"]], ["missed timed", ["Do it today", "Reschedule", "Skip"]], ["missed, a set in it", ["Do it today", "Reschedule"]], ["unfinished", ["Reschedule"]], ["nothing in it", ["Reschedule", "Skip"]]]) assert.deepStrictEqual(o[k].items.map((w) => w.replace(/^\d+ (?=Do it today)/, "")), [...rows, ...own, ...del], who + ", " + k + ": " + JSON.stringify(o[k]));   // (the day's number is the picture's)
    for (const k of ["finished", "skipped"]) assert.deepStrictEqual(o[k].items.filter((w) => /Time|Reschedule|Skip/.test(w)), [], who + ", " + k + ": " + JSON.stringify(o[k])); }
});

test("Add Time there: the wheel under the day line, in the middle, at the next whole hour; the line under the workout's name says the time as the wheel turns and never moves; the row on the page behind says it once the wheel is gone; Change Time brings the wheel back on it, Remove Time takes it away", () => {
  for (const [who, o, coach] of [["the client's app", wheelClient, false], ["Coach view", wheelCoach, true]]) { scene(o); for (const k of ["today", "next", "going"]) {
    const x = o[k], say = who + ", " + k + ": " + JSON.stringify(x), t = x.wheel.time, tail = coach ? ["Copy workout", "Save as template", "Delete workout"] : [], rows = (w) => ["Reschedule", w, ...(k === "going" ? [] : ["Skip"]), ...tail];
    assert.deepStrictEqual([x.menu, x.menu2, x.menu3], [rows("Add Time"), rows("Change Time"), rows("Add Time")], say); assert.ok(x.hour.includes(t), say); assert.deepStrictEqual([x.wheel.up, x.wheel.preview, x.wheel.day], ["wheel", "Upper body", x.was.day + " \u00b7 " + x.said], say);
    const w = x.wheel.at, d = x.wheel.dayBox; near(w.x + w.w / 2, d.x + d.w / 2, 0.6, "under the line's middle: " + say); near(w.y - d.y - d.h, 8, 0.6, "8 points under it: " + say);
    assert.ok(x.turned.time && x.turned.time !== t, "the wheel turned: " + say); assert.deepStrictEqual([x.turned.up, x.turned.day], ["wheel", x.was.day + " \u00b7 " + x.turnedSaid], say); assert.strictEqual(x.still.length, 1, "the line never moved as it turned: " + say); assert.strictEqual(x.still[0], [d.x, d.y, d.w, d.h].map(Math.round).join(), say);
    assert.strictEqual(x.wheel.line, x.was.line, "the row behind waits: " + say); assert.deepStrictEqual([x.closed.up, x.closed.preview, x.closed.time, x.closed.day], ["", "Upper body", x.turned.time, x.turned.day], "closed, the preview still there: " + say); assert.ok(x.closed.line.includes(x.turnedSaid), "the row says it: " + say);
    assert.deepStrictEqual([x.change.up, x.change.time], ["wheel", x.turned.time], say); assert.deepStrictEqual([x.removed.up, x.removed.time, x.removed.day, x.removed.line, x.removed.preview], ["", "", x.was.day, x.was.line, "Upper body"], say); } }
});

test("the wheel goes first and the time is kept, one step at a time: the cross, an arrow and Escape each close the wheel and leave the preview; a slide to the next workout and the preview pulled down take it along; from a list scrolled down its top comes back first, the wheel under the line as ever", () => {
  for (const [who, o] of [["the client's app", waysClient], ["Coach view", waysCoach]]) { scene(o); const at = (k) => [o[k].up, o[k].preview], say = (k) => who + ", " + k + ": " + JSON.stringify(o[k]);
    for (const [k, prev] of [["cross", "Upper body"], ["cross2", ""], ["arrow", "Upper body"], ["arrow2", "Full body"], ["sliding", "Upper body"], ["slid", "Full body"], ["pulling", "Upper body"], ["pulled", ""], ["escape", "Upper body"]]) { assert.deepStrictEqual(at(k), ["", prev], say(k)); assert.ok(/^\d\d:00$/.test(o[k].time) && /^\d\d?:\d\d.* \u00b7 11 exercises$/.test(o[k].line), "kept, and on its row: " + say(k)); }
    for (const by of [90, 9999]) { const x = o["scrolled " + by]; assert.ok(x.from > 50, say("scrolled " + by)); assert.deepStrictEqual([x.to, x.up, x.preview], [0, "wheel", "Upper body"], say("scrolled " + by)); near(x.at.y - x.dayBox.y - x.dayBox.h, 8, 0.6, say("scrolled " + by)); } }
});

test("on small phones, at the larger Text Sizes and with the phone on its side: the wheel wholly on the screen, the day line where it was as it turns, even one that needs a second row for its time, or that comes to need one", () => {
  const box = (l) => [l.dayBox.x, l.dayBox.y, l.dayBox.w, l.dayBox.h].map((v) => Math.round(v * 10) / 10);
  for (const [who, o] of [["the client's app", smallClient], ["Coach view", smallCoach]]) { scene(o); let n = 0, fits = 0; for (const [k, x] of Object.entries(o)) { if (!x || !x.wheel) continue; n++; const say = who + ", " + k + ": " + JSON.stringify(x), w = x.wheel.at;
    assert.deepStrictEqual([x.wheel.up, x.turned.up, x.turned2.up, x.closed.up, x.closed.preview], ["wheel", "wheel", "wheel", "", "Upper body and conditioning"], say); assert.ok(w.x >= 7.5 && w.x + w.w <= x.wheel.cw - 7.5 && w.y >= 7.5 && w.b <= x.wheel.ch - 7.5, "on the screen: " + say);
    for (const l of [x.turned, x.turned2]) { assert.deepStrictEqual(box(l), box(x.wheel), "the line never moves: " + say); assert.deepStrictEqual([l.at.x, l.at.y], [w.x, w.y], say); } assert.ok(x.turned2.time !== x.wheel.time, say); const foot = x.wheel.dayBox.y + x.wheel.dayBox.h; if (foot + 8 + w.h + 8 <= x.wheel.ch) { fits++; assert.ok(Math.abs(w.y - foot - 8) <= 1, "right under it, where the screen has the room: " + say); } }
    assert.deepStrictEqual([n, fits], [6, 3], who + ": three of the six have the room (a 320 by 568 screen at the largest Text Size and the two on their side have not: it stands over a part of the line, its own words saying the time)");
    // "5:30 PM" fits its line and "10:30 PM" does not: one line until the wheel goes, never a second one hidden under it
    const e = o.edge, say = who + ", a line at its limit: " + JSON.stringify(e); assert.ok(e.px, "a Text Size at which it is so: " + say); assert.deepStrictEqual([e.up.up, e.up.time, e.turned.up, e.turned.time, e.closed.up], ["wheel", "17:30", "wheel", "22:30", ""], say); assert.ok(/10:30\sPM$|22:30$/.test(e.turned.day), say); assert.deepStrictEqual(box(e.turned), box(e.up), "the line never moves: " + say); assert.ok(e.closed.dayBox.h > e.up.dayBox.h * 1.5, "its second line, once the wheel is gone: " + say);
    assert.deepStrictEqual(e.fits.map((f) => [f[0], f[1] <= 1]), [[true, true], [false, false]], "a list that just fitted scrolls once the day has its second line, and knows it: " + say); }
});

test("what another device sends while the wheel is up in the preview: a redraw, another workout, a new name or a new day leave the wheel and its line alone; a name so long that the line moves takes the wheel along; finished, skipped, missed or deleted meanwhile it goes, the time kept; the \u2026 menu goes when a row of it changed and stays when none did", () => {
  for (const [who, o] of [["the client's app", underClient], ["Coach view", underCoach]]) { scene(o); const say = (k) => who + ", " + k + ": " + JSON.stringify(o[k]);
    for (const k of ["redraw", "another workout", "renamed", "moved"]) { const x = o[k]; assert.deepStrictEqual([x.up.up, x.after.up, x.then.up, x.end.up], ["wheel", "wheel", "wheel", ""], say(k)); assert.deepStrictEqual([x.then.time, x.end.time, x.then.at.y, x.then.dayBox.h], [x.up.time, x.up.time, x.up.at.y, x.up.dayBox.h], say(k)); if (k !== "moved") assert.strictEqual(x.then.day, x.up.day, say(k)); }
    { const x = o["a longer name"]; assert.ok(x.after.dayBox.y > x.up.dayBox.y + 20, "the name takes a second line: " + say("a longer name")); assert.deepStrictEqual([x.up.up, x.after.up, x.end.up, x.after.preview.slice(0, 21), x.end.time], ["wheel", "", "", "Upper body, shoulders", x.up.time], "the line gone from over the wheel, so the wheel goes: " + say("a longer name")); }
    assert.strictEqual(o.renamed.after.preview, "Upper body, heavy", say("renamed")); assert.ok(o.moved.after.day !== o.moved.up.day && o.moved.after.day.endsWith(o.moved.up.day.split(" \u00b7 ").pop()), say("moved"));
    for (const [k, word] of [["finished", "\u2713 Finished"], ["skipped", "Skipped"], ["missed", "Missed"], ["deleted", ""]]) { const x = o[k]; assert.deepStrictEqual([x.up.up, x.after.up, x.end.up], ["wheel", "", ""], say(k)); assert.ok(word ? x.after.day.includes(word) && x.after.time === x.up.time : x.after.preview === "" && x.after.time === null, say(k)); }
    assert.deepStrictEqual([o["menu, redraw"].up, o["menu, a time set elsewhere"].up, o["menu, a set logged elsewhere"].up], ["menu", "", ""], who); }
});

test("a phone alert tapped while the wheel is up, in the preview or at the row: the wheel goes, its time kept, and what the alert is about opens with nothing over it: another workout's preview, whose own Change Time works, a new workout's row, lit, or for the coach the workout itself; an alert about the very workout in the preview leaves the wheel alone", () => {
  scene(alertClient); scene(alertCoach); let n = 0;
  for (const [who, o] of [["the client's app", alertClient], ["Coach view", alertCoach]]) for (const [k, x] of Object.entries(o)) { if (!x || !x.after) continue; n++; const say = who + ", " + k + ": " + JSON.stringify(x), [where, kind, id] = k.split(/, | /), a = x.after, inPreview = where === "preview";
    assert.deepStrictEqual([x.up.up, x.up.preview], ["wheel", inPreview ? "Upper body" : ""], say); assert.ok(/^\d\d:00$/.test(x.up.time), say); assert.strictEqual(a.time, x.up.time, "the time kept: " + say);
    if (kind === "soon" && id === "x" && inPreview) { assert.deepStrictEqual([a.up, a.preview, a.day], ["wheel", "Upper body", x.up.day], "left as it is: " + say); continue; }
    assert.strictEqual(a.up, "", "the wheel gone: " + say); if (a.line !== null) assert.ok(/^\d\d?:\d\d.* \u00b7 11 exercises$/.test(a.line), "its row says it: " + say);
    if (kind === "soon") { assert.deepStrictEqual([a.preview, x.lit], [id === "x" ? "Upper body" : "Lower body", ""], say); if (id === "x") assert.ok(a.day.endsWith(a.line.split(" \u00b7 ")[0]), "its preview says the time just picked: " + say);
      else assert.deepStrictEqual([x.menu.slice(0, 3), x.wheel.up, x.wheel.time, x.wheel.preview, x.end.up, x.end.preview, x.end.time], [["Reschedule", "Change Time", "Skip"], "wheel", "09:15", "Lower body", "", "Lower body", "09:15"], say); }
    else if (kind === "new") assert.deepStrictEqual([a.preview, a.view, x.lit], ["", "client", "n"], say);
    else assert.deepStrictEqual([a.preview, a.view, x.page], ["", "training", id], say); }
  assert.strictEqual(n, 10, "each kind, from the preview and from the row");
});

test("a client who changes a time, by the swipe's Time or in the preview, is told to the coach from the time it had to the new one; a first time is no change, and is not", () => {
  const o = scene(told), say = JSON.stringify(o); for (const road of ["swipe", "preview"]) { const c = o[road + ", changed"], f = o[road + ", first"]; assert.deepStrictEqual([c.time, c.saves, c.told], ["18:30", true, ["17:30", "18:30"]], road + ": " + say); assert.ok(/^\d\d:00$/.test(f.time) && f.saves, road + ": " + say); assert.strictEqual(f.told, null, road + ": " + say); }
});

test("on a Mac: two fingers on the trackpad open the swipe, a click on Time the wheel, Escape closes it; a right-click's Add Time at the row, even after a sync drew the rows anew under its menu; a row's wheel gone as another's preview opens, whose \u2026 works; a double click on Add Time in the preview's \u2026 leaves the wheel up; by the keyboard: the \u2026, \u2193, Return, the wheel's own arrows, Escape back on the \u2026, Escape again back on the row", () => {
  const M = scene(mac), say = JSON.stringify(M); assert.deepStrictEqual(M.behind.acts.map((a) => a.word), ALL, say); assert.deepStrictEqual([M.behind.open, M.behind.acts[1].color], [226, TEAL], say);
  assert.deepStrictEqual([M.swipe.up, M.swipe.open, M.swipeEscape.up, M.swipeEscape.time], ["wheel", false, "", M.swipe.time], say); assert.ok(/^\d\d:00$/.test(M.swipe.time), say); assert.deepStrictEqual([M.menu[0], M.menu[1], M.menu[2]], ["Reschedule", "Add Time", "Skip"], say);
  assert.deepStrictEqual([M.dbl.up, M.dbl.preview], ["wheel", "Upper body"], say); assert.deepStrictEqual([M.keyMenu, M.keyRow, M.keyWheel], ["in the menu", "Add Time", "in the wheel"], say); assert.ok(M.keyTurn[0] !== M.keyTurn[1] && M.keyTurn[2] === "wheel", say);
  for (const [how, o] of Object.entries(M.over)) { const at = how + ": " + JSON.stringify(o); assert.deepStrictEqual([o.up, o.open.up, o.open.preview], ["wheel", "", "Lower body"], "the wheel at the row goes as another's preview opens: " + at); assert.ok(o.menu.includes("Add Time") && o.picked, at); assert.deepStrictEqual([o.wheel.up, o.wheel.preview], ["wheel", "Lower body"], "and that preview's own menu works: " + at); }
  { const r = M.right, w = r.wheel; assert.ok(r.menu.includes("Add Time") && r.anew && r.picked, say); assert.deepStrictEqual([w.up, w.days], ["wheel", false], say); near(w.at.y, w.row.b + 8, 1, "a right-click's Add Time after a sync drew the rows anew: at the row, not in the screen's corner: " + say); assert.ok(w.at.x > 100, say); }
  assert.deepStrictEqual(M.keyEscape, ["", "Upper body", M.keyTurn[1], "pvMore"], say); assert.deepStrictEqual(M.keyEscape2, ["", "", "row x"], say);
});
