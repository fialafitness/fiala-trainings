// v387 (his ask of 19 Dec 2026: "I want to be able now to copy a workout after I pick the client ... to the calendar window to pick a date ..
// I want to be able to pick a multiple dates at the time .. look at how apple would do it"; his picks after the picture Copy-several-days.jpg:
// B, "Tap the days + Repeat", and "Both": Copy workout and a template's Use for client; redrawn as his ask of 20 Dec 2026, "do it just like
// apple does it in their callendar ... the moment I click on it it becomes selected .. if I click on the same dte again it unselects", his pick
// "After a number" and his "Yes, build it" after the picture Copy-several-days-your-way.jpg). A tap selects a date (the purple circle), a tap
// again takes it off, every date alike; Repeat is Apple's Calendar's (Never, Every Day, Every Week, Every 2 Weeks, Every Month) with its End After
// row (- 4 times +); only the dates tapped are drawn; the button names what it makes ("Copy 3 Workouts"), with words in its place until a date is
// selected. One day: as before (Copy's copy opens, a template's note says Open). Several: the page stays, with the note (Show: her calendar on the
// first one's week), and Back from there goes back one step at a time. The pickers that take one day (Move to, Reschedule, Starts, Ends, Time
// Away, a week of templates) are as they were.
// The real page in headless Chrome, real touches, made-up people (copy-days-v387-probe.mjs, each scene in a process of its own). All fail on v386.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "copy-days-v387-probe.mjs"), ...args], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const add = (iso, n) => { const [y, m, d] = iso.split("-").map(Number), t = new Date(y, m - 1, d + n, 12); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); };   // local days, never UTC (tests-local-dates)
const plan = (picks, weeks) => { const out = new Set(picks); for (const p of picks) for (let w = 1; w < weeks; w++) out.add(add(p, 7 * w)); return [...out].sort(); };   // the rule, written again: each date tapped and its weekly repeats (Every Week, End After `weeks` times)
const reps = (picks, weeks) => plan(picks, weeks).filter((k) => !picks.includes(k));
const foot = (o) => o && { rep: o.rep, times: o.times, line: o.line, done: o.done, hint: o.hint, ticks: o.ticks, reps: o.reps, drawn: o.drawn };

const copy = run("copy");
test("v387: Copy workout's days take several: a tap selects a date, a second takes it off; words in the button's place until one is selected; the button counts", () => {
  assert.ok(!copy.error, copy.error);
  const { d3, d5, d10 } = copy.days, f = copy.fmt;
  assert.deepStrictEqual([copy.opened.up, copy.opened.multi, copy.opened.title], [true, true, "Copy to Bob Stone"], "Bob picked: his calendar, several days at once (v386: one tap copied to that day)");
  assert.deepStrictEqual(foot(copy.opened), { rep: "Never", times: null, line: "", done: null, hint: "Select Days to Copy To", ticks: [], reps: [], drawn: 0 }, "nothing selected: Repeat Never, no End After, no button, words in its place");
  assert.deepStrictEqual(foot(copy.one), { rep: "Never", times: null, line: "", done: "Copy Workout", hint: null, ticks: [d3], reps: [], drawn: 0 }, "one day: its circle and Copy workout (v389, the owner's pick B: no line under the month)");
  assert.deepStrictEqual(copy.one.pressed, [d3], "a toggle to VoiceOver: pressed");
  assert.deepStrictEqual(foot(copy.three), { rep: "Never", times: null, line: "", done: "Copy 3 Workouts", hint: null, ticks: [d3, d5, d10], reps: [], drawn: 0 }, "three days: the count on the button");
  assert.deepStrictEqual(foot(copy.offAgain), { rep: "Never", times: null, line: "", done: "Copy 2 Workouts", hint: null, ticks: [d3, d5], reps: [], drawn: 0 }, "a date selected, tapped again: off");
  assert.deepStrictEqual(copy.again.ticks, [d3, d5, d10]);
  assert.deepStrictEqual(copy.noteUnder, { during: { inert: true, up: true }, after: { inert: false } }, "a note still up from before is out of reach under the days, and back after (check round 2, D-4, older: Tab reached its Show)");
  assert.strictEqual(copy.rewrites, 0, "a sync's redraws leave the spoken line untouched (check round 2, D-5)");
  assert.deepStrictEqual(copy.errors, []);
});

test("v387 (his redesign of 20 Dec 2026): Repeat as Apple's Calendar's, Never, Every Day, Every Week, Every 2 Weeks, Every Month, in the app's own menu over the days (Escape closes the menu only), with End After (- 4 times +): each date selected repeats so; only the dates selected are drawn; a tap on any date selects it or takes it off, every date alike", () => {
  const { d3, d5, d10, d17 } = copy.days, f = copy.fmt, picks = [d3, d5, d10];
  assert.deepStrictEqual(copy.menu, ["✓ Never", "Every Day", "Every Week", "Every 2 Weeks", "Every Month"], "the menu, Never ticked (Apple's Calendar's Repeat, less Every Year and Custom)");
  assert.deepStrictEqual(copy.escape, { menu: null, days: true }, "Escape: the menu goes, the days stay");
  const all = plan(picks, 4);
  assert.deepStrictEqual(foot(copy.weeks4), { rep: "Every Week", times: "4 times", line: "", done: "Copy " + all.length + " Workouts", hint: null, ticks: picks, reps: reps(picks, 4), drawn: 0 }, "Every Week, 4 times: each date selected and its weeks; only the dates selected drawn (the repeats said by Repeat, End After and the button: v389, no line)");
  assert.strictEqual(all[0] === d3 && all[all.length - 1] === copy.days.last, true, "the line's first and last day");
  const with17 = plan([...picks, d17], 4);
  assert.deepStrictEqual(foot(copy.repOff), { rep: "Every Week", times: "4 times", line: "", done: "Copy " + with17.length + " Workouts", hint: null, ticks: [...picks, d17], reps: reps([...picks, d17], 4), drawn: 0 }, "a date a repeat falls on, tapped: selected as a date of its own, its own repeats with it");
  assert.deepStrictEqual(foot(copy.repOn), foot(copy.weeks4), "tapped again: off");
  assert.deepStrictEqual(copy.menu4[2], "✓ Every Week", "the menu ticks the choice in effect");
  const afterBoth = plan([d3, d5], 4);
  assert.deepStrictEqual([copy.bothOff.ticks, copy.bothOff.reps, copy.bothOff.done], [[d3, d5], reps([d3, d5], 4), "Copy " + afterBoth.length + " Workouts"], "a date selected that is also a repeat of another (d3's next week): off as a date of its own, still made as d3's repeat");
  assert.deepStrictEqual(foot(copy.bothOn), foot(copy.weeks4), "tapped again: selected again");
});

test("v387: Copy N workouts makes a copy on each day of the workout as it is (Bob's calendar), leaves Jane's alone, stays on the workout with the note; Show opens Bob's calendar on the first one's week, and Back goes back one step at a time (the workout copied, then Jane's page, then Clients)", () => {
  const { d3, d5, d10 } = copy.days, want = plan([d3, d5, d10], 4);
  assert.deepStrictEqual(copy.before, [], "nothing copied before the button");
  assert.deepStrictEqual(copy.made, want.map((date) => ({ title: "Upper body", date, rows: 2 })), "a copy on each day, with its exercises");
  assert.strictEqual(copy.jane, 1, "Jane's own workouts as they were");
  assert.deepStrictEqual(copy.after, { view: "training", id: "t1", back: "Jane Smith", days: true, note: { who: "Added to Bob Stone", what: "Upper body · " + want.length + " days", go: "Show" } }, "the days closed, the page stays on the workout copied, with the note");
  assert.deepStrictEqual([copy.dockUp, copy.dockAfter], [{ dock: true, main: true }, { dock: false, main: false }], "the page and its dock out of reach while the days are up, back after (check round 1, B-5, older: the keyboard's Tab reached the round + under the sheet)");
  const monday = (iso) => { const [y, m, d] = iso.split("-").map(Number), t = new Date(y, m - 1, d, 12); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t; };
  const weeks = Math.round((monday(want[0]) - monday(copy.today)) / 6048e5);
  assert.deepStrictEqual(copy.shown, { view: "client", id: "c2", back: "Upper body", weekOff: weeks }, "Show: Bob's page on the week of the first copy, Back named for the workout copied");
  assert.deepStrictEqual([copy.back1, copy.back2, copy.back3], [{ view: "training", id: "t1", back: "Jane Smith" }, { view: "client", id: "c1", back: "Clients" }, { view: "clients", id: null, back: "Clients" }], "Back: the workout copied, then its client's page, then Clients (never round between the two)");
});

test("v387: Copy workout to one day: the copy opens, as before", () => {
  const r = run("one");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.foot.done, r.foot.ticks], ["Copy Workout", [r.after.day]]);
  assert.deepStrictEqual(r.after, { view: "training", title: ["c2", "Upper body", r.after.day], day: r.after.day, note: null, n: 1 }, "Bob's copy, opened; no note");
  assert.deepStrictEqual(r.errors, []);
});

test("v387: Copy workout from the preview over Jane's own page, to Jane, on two days: the preview closes, the note; Show stays on her page (Back as before)", () => {
  const r = run("preview");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.pv, r.pvMenu, r.opened.title, r.opened.hint, r.two.done], [true, true, "Copy to Jane Smith", "Select Days to Copy To", "Copy 2 Workouts"]);
  assert.deepStrictEqual(r.after, { view: "client", id: "c1", back: "Clients", pv: false, note: { who: "Added to Jane Smith", what: "Upper body · 2 days", go: "Show" }, made: 2 });
  assert.deepStrictEqual([r.shown, r.back], [{ view: "client", id: "c1", back: "Clients" }, { view: "clients", id: null, back: "Clients" }], "her page, on the week; Back: Clients");
  assert.deepStrictEqual(r.errors, []);
});

test("v387: Copy workout from a finished workout's preview opened from History, to two days: the note over History; Show leaves History for her week, Back comes back to History, then her page", () => {
  const r = run("history");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.pvMenu, r.after], [true, { view: "client", id: "c1", back: "Back", page: "vHistory", note: { who: "Added to Jane Smith", what: "Upper body \u00b7 2 days", go: "Show" } }]);
  const monday = (iso) => { const [y, m, d] = iso.split("-").map(Number), t = new Date(y, m - 1, d, 12); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t; };
  assert.deepStrictEqual(r.shown, { view: "client", id: "c1", back: "History", page: "vClient", weekOff: Math.round((monday(r.shown.first) - monday(r.shown.today)) / 6048e5), first: r.shown.first, today: r.shown.today }, "her Workouts page on the first copy's week, Back named History (it stayed on History)");
  assert.deepStrictEqual([r.back1, r.back2], [{ view: "client", id: "c1", back: "Back", page: "vHistory" }, { view: "client", id: "c1", back: "Clients", page: "vClient" }], "Back: History, then her page");
  assert.deepStrictEqual(r.errors, []);
});

test("v387: a template's Use for client takes several days too (his \"Both\"): from the Templates list, two days, two workouts and the note's Show; from the template's own page, one day, the note's Open, as before", () => {
  const r = run("templates");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.opened.title, r.opened.hint, r.opened.done, r.two.done], ["Add Push day to Bob Stone", "Select Days to Add To", null, "Add 2 Workouts"]);
  assert.deepStrictEqual([r.list.view, r.list.id === r.list.templates, r.list.note, r.list.made.map((w) => w.date)], ["client", true, { who: "Added to Bob Stone", what: "Push day · 2 days", go: "Show" }, r.two.ticks], "the Templates page stays, Bob has both");
  assert.deepStrictEqual([r.page.title, r.page.hint, r.pageOne.done], ["Add to Jane Smith", "Select Days to Add To", "Add Workout"]);
  assert.deepStrictEqual([r.pageAfter.view, r.pageAfter.id, r.pageAfter.note.go, r.pageAfter.note.who, r.pageAfter.made.length, r.pageAfter.made[0].date], ["training", "tp", "Open", "Added to Jane Smith", 1, r.pageAfter.day]);
  assert.ok(/^ \u00b7 \w{3}, \w{3} \d+/.test(r.pageAfter.tail || ""), "check round 5, J-3: the one-day note keeps its day apart, so a long name gives way to it: " + r.pageAfter.tail);
  assert.deepStrictEqual(r.errors, []);
});

test("v387: a picker that takes one day (Move to) is as it was: no Repeat, no button, a tap picks the day", () => {
  const r = run("single");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.move.multi, r.move.rep, r.move.done, r.move.hint], [false, null, null, null]);
  assert.deepStrictEqual(r.moved, { picked: r.moved.day, day: r.moved.day, up: false });
});

for (const dark of [false, true]) test("v387: the look (" + (dark ? "dark" : "light") + "): a date selected wears the purple circle, white number, today's too; a date a repeat falls on is drawn as any other (his redesign of 20 Dec 2026); Repeat, the words and the button stacked under the month", () => {
  const r = run("look", dark ? "dark" : "light"), l = r.look;
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([l.tick.bg, l.tick.fg, l.tick.w], [l.brand, "rgb(255, 255, 255)", "600"], "the purple circle" + (l.pickIsToday ? ", over today's" : ""));
  assert.deepStrictEqual([l.tick2.bg, l.tick2.fg], [l.brand, "rgb(255, 255, 255)"]);
  assert.ok(l.rep && l.plain, JSON.stringify(l));
  assert.deepStrictEqual([l.rep.bg, l.rep.fg, l.rep.w], [l.plain.bg, l.plain.fg, l.plain.w], "a date a repeat falls on is drawn as any other: only the dates selected are drawn (the repeats said by Repeat, End After and the button)");
  const f = l.foot;
  assert.ok(f.rep && !f.line && f.done && f.rep.b <= f.done.y && f.done.b <= f.sheet.b, "Repeat, then the button (v389, the owner's pick B: no line between them): " + JSON.stringify(f));
  assert.ok(f.sheet.y >= 0 && f.sheet.h <= l.view.h, "the sheet fits the phone: " + JSON.stringify(f.sheet));
});

// ---------- check round 1 (19 Dec 2026, two reviewers; each fixed, each test fails on v386) ----------
test("v387 check round 1, A-1 and A-5: Back from Show goes to the workout copied as it was opened (from History: its own Back still History), and to the Progress tab's Workouts page on its own tab", () => {
  const r = run("r1-ways");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.onW.from, r.onW.back], ["history", "History"], "(the setup) the workout opened from History");
  assert.deepStrictEqual([r.hShown.id, r.hShown.back], ["c2", "Upper body"]);
  assert.deepStrictEqual([r.hBack1, [r.hBack2.page, r.hBack2.id]], [{ view: "training", id: "t1", from: "history", back: "History", tab: "workouts", page: "vTraining" }, ["vHistory", "c1"]], "Back: the workout, still from History; Back again: History (A-1: it said Jane Smith and skipped History)");
  assert.deepStrictEqual([r.wOn.page, r.wOn.tab], ["vWorkouts", "progress"], "(the setup) the Progress tab's Workouts page");
  assert.deepStrictEqual([r.wShown.id, r.wShown.back], ["c2", "Workouts"]);
  assert.deepStrictEqual([[r.wBack1.page, r.wBack1.tab], [r.wBack2.page, r.wBack2.tab, r.wBack2.back]], [["vWorkouts", "progress"], ["vClient", "progress", "Clients"]], "Back: the Workouts page, then her page on Progress (A-5: on her Workouts tab)");
  assert.deepStrictEqual([r.tOn.tab, r.tShown.tab, [r.tBack1.view, r.tBack1.id], [r.tBack2.view, r.tBack2.tab]], ["notes", "workouts", ["training", "t1"], ["client", "notes"]], "her workout opened from her Coaching tab: Back from Show's page puts Coaching back (A-8: her Workouts tab)");
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 1, A-2 and A-4: Show over her own page keeps how the page was opened (a child's Personal Details: Back still goes there); the workout copied deleted on his other device meanwhile: Back is the page's own, never a Back that stays", () => {
  const r = run("r1-here");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.kOn.from, r.kOn.back], ["kid", "Personal Details"], "(the setup) her page from a child's Personal Details");
  assert.deepStrictEqual([r.kShown.from, r.kShown.back, r.kBack.id], ["kid", "Personal Details", "c3"], "Show keeps the way back (A-2: Back said Clients and went there)");
  assert.deepStrictEqual([r.gShown.back, r.gGone.back, r.gBack.view], ["Upper body", "Clients", "clients"], "the workout copied gone: Back says Clients and goes there at once (A-4: it named her and stayed)");
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 1, A-3: several days added from a template's own page with unsaved changes: Show waits for Save template, then lands on the week the workouts went into", () => {
  const r = run("r1-draft");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.dAfter.note.go, r.dAfter.made.length], ["Show", 2]);
  assert.deepStrictEqual([r.dWaiting.view, r.dWaiting.held], ["training", true], "Show held by the unsaved changes");
  assert.deepStrictEqual(r.dBar, { under: { bar: true, inert: true }, after: { bar: true, inert: false } }, "check round 3, F-6 (older): the Unsaved changes bar out of reach under the days (Tab went on to Discard and Save template), back after");
  assert.deepStrictEqual([r.dLanded.view, r.dLanded.id, r.dLanded.weekOff], ["client", "c2", r.dLanded.want], "after Save template: Bob's page on their week (A-3: this week)");
});

for (const [why, size, root] of [["a phone, the usual Text Size", "402x874", ""], ["a phone, a larger Text Size", "402x874", "21.65"], ["the smallest phone, the largest Text Size", "375x667", "24"], ["the smallest phone", "375x667", ""]]) test("v387 check round 1, B-2 and B-3 (" + why + "): nothing moves as days are ticked, in two months and with next year's days; the button is on the screen", () => {
  const r = run("r1-foot", root || "light", size), s = r.steps, [w, h] = size.split("x").map(Number);
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(s.map((x) => [x.top, x.grid, x.btnTop, x.lineH]), s.map(() => [s[0].top, s[0].grid, s[0].btnTop, s[0].lineH]), "the sheet, the month, the button and the line stay where they were (B-2: the month went up 8 to 30 points): " + JSON.stringify(s));
  assert.deepStrictEqual([s[0].hint, s[1].hint], [true, false], "the words in the button's place, then the button");
  assert.ok(s.every((x) => x.btnBottom <= x.vh && x.btnTop >= 0), "the button on the screen (B-3: below the foot of the smallest phone until the sheet was scrolled): " + JSON.stringify(s.map((x) => [x.btnTop, x.btnBottom, x.vh])));
  assert.ok(s[2].line === "" && s.every((x) => x.vh === h) && w > 0, "(v389, the owner's pick B: no line under the month)");
});

test("v387 (his redesign of 20 Dec 2026) and check round 46, CE-4: a date selected, tapped again, goes with its repeats, and a new date's repeats come whole; the last day drawn makes its End After number too, past the last month drawn (round 1's A-7 cut it, End After saying more than was made)", () => {
  const r = run("r1-state"), { d10 } = r.days || {};
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.offFirst.ticks, r.offFirst.reps, r.offFirst.done], [[], [], null], "a date selected, tapped again: off, its repeats with it");
  assert.deepStrictEqual([r.later.ticks, r.later.reps, r.later.times], [[d10], reps([d10], 4), "4 times"], "a new date: its repeats whole, End After as it was left");
  assert.deepStrictEqual([r.lastMonth.shown, r.atEndSet, r.atEnd.ticks, r.atEnd.reps, r.atEnd.done, r.atEnd.times, r.atEndPlus], [r.lastMonth.last, true, [r.lastMonth.end], [1, 2, 3, 4, 5, 6, 7].map((w) => add(r.lastMonth.end, 7 * w)), "Copy 8 Workouts", "8 times", null], "the last day drawn, Every Week, 8 times: eight copies, as End After says (CE-4)");
});

test("v387 check round 1, B-4: on his Mac the Repeat row is as wide as the button, its value written as a sheet's pop-up buttons write theirs", () => {
  const r = run("look", "light", "1280x800"), l = r.look;
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([l.foot.rep.x, l.foot.rep.w], [l.foot.done.x, l.foot.done.w], "the row's edges are the button's (B-4: 480 wide, 8 short)");
  assert.deepStrictEqual([l.value.size, l.value.color], [l.value.label, l.value.want], "the value at the row's own size, in the secondary grey (B-4: 15 px in the tertiary grey)");
});

test("v387 check round 1, B-6, B-8, B-9 (402 x 874, the largest Text Size): the days' words shorten before any \u2026 and the Repeat value stays whole; a double tap on the button's end makes the copies once and keeps the note", () => {
  const r = run("r1-more", "24", "402x874");
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.line.text, "", "B-6 (v389, the owner's pick B): no line under the month; the count is the button's: " + JSON.stringify(r.line));
  assert.deepStrictEqual([r.value, r.times, r.done], [{ text: "Every Week", whole: true }, { text: "8 times", whole: true }, "Copy 24 Workouts"], "B-9: Repeat's value and End After's whole (it read \"8 we\u2026\")");
  assert.deepStrictEqual(r.after, { note: { who: "Added to Bob Stone", what: "Upper body \u00b7 24 days", go: "Show" }, made: 24, rows: 2 }, "B-8: the second press, eaten, beside the note: the note stays (it vanished at once), the workout copied unchanged");
  assert.strictEqual(r.open.pos, "sticky", "a phone upright: the foot keeps to the sheet's foot (B-3)");
});

test("v387 check round 1, B-7: a phone on its side (667 x 375): the days come first and the foot after the month (the pinned foot left 63 points for the days); the usual size keeps it pinned", () => {
  const side = run("r1-more", "light", "667x375"), up = run("r1-more", "light", "402x874");
  assert.ok(!side.error && !up.error, side.error || up.error);
  assert.deepStrictEqual([side.open.pos, side.open.days >= 200], ["static", true], JSON.stringify(side.open));
  assert.deepStrictEqual([up.open.pos, up.line.whole, up.after.made], ["sticky", true, 24]);
});

// ---------- check round 2 (19 Dec 2026, two more reviewers; each fixed, each test fails on v386) ----------
test("v387 check round 2, C-1, C-2, C-4, C-5: several days copied from his Client view show the note (it was hidden with his client look); Show over her page with the month open folds it to the copies' week; a workout with no name and nothing in it takes one day, its copy opening, as before", () => {
  const r = run("r2");
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.look.bodyClient, true, "(the setup) his Client view of the workout");
  assert.deepStrictEqual([r.cv.note && r.cv.note.what, r.cv.seen.display, r.cv.seen.rects, r.cv.bob], ["Upper body \u00b7 2 days", "flex", 1, 2], "C-1: the copies made, and the note on the screen");
  assert.deepStrictEqual([r.cvShown.id, [r.cvBack.view, r.cvBack.id, r.cvBack.client]], ["c2", ["training", "t1", true]], "check round 3, E-1: Back from Show comes back to the workout in his Client view, as it was left (it came back in the Coach view)");
  assert.deepStrictEqual([r.mOpen, r.mShown.cal.open, r.mShown.weekOff, r.mShown.chips], [true, false, r.mShown.want, [r.mShown.a]], "C-2: her month was open: Show folds it, on the week of the first copy");
  assert.deepStrictEqual([r.eOpen.multi, r.eOpen.hint, r.eOpen.rep], [false, null, null], "C-4: no Repeat and no button for an empty workout");
  assert.deepStrictEqual([r.eAfter.view, r.eAfter.title], ["training", ["c2", r.eAfter.picked, 0]], "C-4: a tap copies it there and the copy opens (as v386), so leaving it empty takes it away");
  assert.deepStrictEqual([r.dbl.tapped, r.dbl.view, r.dbl.id, r.dbl.tab], [true, "client", "c2", "workouts"], "C-5 (older, since v333): a double tap on Show opens Bob's Workouts page and its second press changes nothing there (it switched his tab)");
  assert.deepStrictEqual(r.errors, []);
});

for (const [why, root, size, mode] of [["an iPhone SE", "", "375x667", ""], ["a short Mac window", "", "1280x700", "wheel"]]) test("v387 check round 2, D-1 (" + why + "), and v389 (the owner's ask of 21 Dec 2026: the regular month everywhere): a six-week month with Repeat and the button keeps its regular size; its last week under the pinned foot wears the hairline and the sheet scrolls to it (never unseen)", () => {
  const r = run("r2-fit", root || "light", size, mode);
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.at.weeks, r.at.pos, r.at.lastHidden, r.at.under, r.at.max > 0], [6, "sticky", true, true, true], JSON.stringify(r.at));
});

test("v387 check round 2, D-1 to D-3 (the largest Text Size on an iPhone SE; a Mac window 560 tall): days under the pinned foot show its hairline, a day the keyboard reaches scrolls clear of it, and a wheel over the words or Repeat scrolls the sheet", () => {
  const se = run("r2-fit", "24", "375x667"), mac = run("r2-fit", "light", "1280x560", "wheel");
  assert.ok(!se.error && !mac.error, se.error || mac.error);
  for (const r of [se, mac]) {
    assert.deepStrictEqual([r.at.lastHidden, r.at.under, r.at.max > 0], [true, true, true], "(the setup) the last week under the foot, and its hairline (D-1): " + JSON.stringify(r.at));
    assert.deepStrictEqual([r.first.under, parseInt(r.first.pad, 10) > 100], [true, true], "from the start, before any tick (D-6: only after one): " + JSON.stringify(r.first));
    assert.deepStrictEqual([r.focused.lastHidden, r.focused.scroll > 0], [false, true], "the keyboard on the last day: scrolled clear of the foot (D-2): " + JSON.stringify(r.focused));
  }
  assert.deepStrictEqual(mac.wheel.dpRep.scroll, mac.wheel.dpRep.max, "D-3: the wheel over Repeat scrolls the sheet (it scrolled nothing; v389: no words under the month)");
  assert.strictEqual(mac.wheel.dpDone.scroll, mac.wheel.dpDone.max, "round 13, Z-1: and over the button (one line since round 10, it stopped the wheel)");
});

// ---------- check round 3 (19 Dec 2026, two more reviewers; each fixed) ----------
for (const [why, root, size] of [["an iPhone SE, Text Size two steps up", "20", "375x667"], ["his phone's size, the largest Text Size", "24", "402x874"], ["an iPhone SE", "", "375x667"]]) test("v387 check round 3, F-1 to F-4 (" + why + "): a Repeat pick moves nothing; the hairline only when a day of the month shown is under the foot; VoiceOver hears which kind of day; a Text Size changed while the days are up is measured again", () => {
  const r = run("r3", root || "light", size);
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.after.top, r.after.rep], [r.before.top, r.before.rep], "F-1: the row was laid out for its longest value: \"Every 2 Weeks\" picked after Every Week moves nothing (it wrapped under its label at the pick, 41-48 points)");
  assert.deepStrictEqual([r.before.month, r.back.month], [r.back.month, r.before.month]);
  for (const g of [r.before, r.after, r.prev, r.back, r.bigger]) assert.strictEqual(g.under, g.hidden, "F-2: the hairline exactly when a day of the month shown is under the foot (it showed over blank space when only another month was taller): " + JSON.stringify(g));
  assert.deepStrictEqual(r.labels.pressed, ["true", "false"], "the date selected on; the date its repeat falls on drawn as any other (his redesign of 20 Dec 2026)");
  assert.ok(/^[^:]*, repeats every 2 weeks(:|$)/.test(r.labels.tick) && !/repeat/i.test(r.labels.rep), "F-3: the date Selected says how it repeats, in words, not by colour alone; its repeat's date says nothing of it: " + JSON.stringify(r.labels));
  assert.deepStrictEqual(r.bigger.pad, r.footH + "px", "F-4: after a Text Size change with no resize: the padding is the foot's new height (and the hairline follows it, above)");
});

for (const [why, root, size, insets] of [["an iPhone SE under its status bar", "", "375x667", "20,0"], ["an iPhone mini", "", "375x812", "50,34"], ["a 6.1-inch iPhone", "", "390x844", "47,34"]]) test("v387 check round 3, F-2 (" + why + ", its own status bar and home indicator): a six-week month with four days ticked: every week and the button whole, nothing under the foot", () => {
  const r = run("r3-phone", root || "light", size, insets);
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.fit.weeks, r.fit.btnOn, r.fit.lastHidden ? r.fit.max > 0 : true], [6, true, true], "(v389, the regular month everywhere: the button always whole; a last week under the foot only where the sheet scrolls to it): " + JSON.stringify(r.fit));
});

test("v387 check round 3, F-5: an iPhone SE at the largest Text Size: a ticked day's two digits stay inside their circle (they ran past it)", () => {
  const r = run("r3-phone", "24", "375x667", "20,0");
  assert.ok(!r.error, r.error);
  assert.ok(r.numbers.length === 4 && r.numbers.every((x) => x.text <= x.circle - 2), JSON.stringify(r.numbers));
  assert.deepStrictEqual([r.fit.btnOn, r.fit.lastHidden], [true, true], "(there the month is taller than the sheet: the button stays, its last week under the hairline)");
});

for (const size of ["1280x800", "1280x700"]) test("v387 check round 3, F-7, and v389: his Mac, a window " + size.split("x")[1] + " tall: the regular month (the owner's ask of 21 Dec 2026: no smaller month anywhere)", () => {
  const r = run("r3-mac", "light", size, "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.mac.circle, r.mac.coarse, size === "1280x800" ? r.mac.max : 0], [38, false, 0], JSON.stringify(r.mac));
});

// ---------- check round 4 (19 Dec 2026; each fixed) ----------
test("v387 check round 4, G-1: the edge swipe back from Show to a workout left in his Client view (Open workouts in: Coach) slides in its picture in that look, and lands in it", () => {
  const r = run("r4-back", "light", "402x874", "swipe");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.left.client, r.during, [r.landed.view, r.landed.client]], [true, { picture: true, look: "client" }, ["training/t1", true]], "(G-1: no picture, a blank page and the Coach switch slid in, then it landed in the Client look): " + JSON.stringify(r));
});

test("v387 check round 4, G-2: Back from Show to a long workout left in the Coach view (Open workouts in: Client), read to its end: in that view, where it was left", () => {
  const r = run("r4-back", "light", "402x874", "button");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.left.client, r.left.y === r.left.max && r.left.y > 2000], [false, true], "(the setup) " + JSON.stringify(r.left));
  assert.deepStrictEqual([r.landed.view, r.landed.client, r.landed.y], ["training/t1", false, r.left.y], "(G-2: at 956, the Client view's height had capped it): " + JSON.stringify(r.landed));
});

test("v387 check round 4, H-1 to H-4: the note over her page hides the tab bar under it, and gives it back; the pinned foot keeps a little sheet above Repeat for its hairline; a long name gives way to the count; VoiceOver hears what a day is before its workouts", () => {
  const r = run("r4-look");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.note.up, r.note.tabbar], [true, { shown: true, visibility: "visible" }], "H-1, and v389 (the owner's idea of 21 Dec 2026, \"above the glass bar\"): the note above her tab bar, the bar kept in sight (v387 hid it under the note)");
  assert.deepStrictEqual(r.after, { note: false, visibility: "visible" }, "a tap elsewhere: the note goes, the tab bar is back");
  assert.deepStrictEqual([r.note.name, r.note.tail, r.note.tailIn], ["Upper body strength and conditioning", " \u00b7 2 days", true], "H-3: the count whole inside the note, the name giving way (it read \"Upper body strength a\u2026\")");
  assert.deepStrictEqual([r.foot.pos, r.foot.gap], ["sticky", 6], "H-2: 6 points of sheet between the foot's top (its hairline) and Repeat");
  assert.ok(/^[^:]*, repeats every week: Full body/.test(r.label), "H-4: the day's state before its workout (it read \"Full body, repeats every week\"): " + r.label);
});

// ---------- check round 5 (19 Dec 2026; each fixed) ----------
for (const size of ["440x956", "1280x800"]) test("v387 check round 5 (" + size + "): J-1 the note takes her tab bar's own box; J-2 a keyboard's Copy from the preview gives its place back to her day; I-1 a press begun in the eaten window takes the note away when its click opens her card; I-2 a Repeat change forgets an exception no tick reaches; I-3 the workout copied deleted as Show is pressed: Back still goes to its client", () => {
  const r = run("r5", "light", size);
  assert.ok(!r.error, r.error);
  const aboveBar = (n, tb, ad) => near(n.l, tb.l) && near(n.r, ad ? ad.r : tb.r) && near(n.b, Math.min(tb.t, ad ? ad.t : tb.t) - 10, 2);
  assert.ok(aboveBar(r.j.note, r.j.tabbar, r.j.add), "J-1, and v389 (the owner's idea, \"above the glass bar\"): the note from her tab bar's left edge to the round +'s right edge, 10 points above them (it took the tab bar's own box, the bar hidden under it): " + JSON.stringify(r.j));
  assert.deepStrictEqual([r.chip, r.j.focus], [true, "today"], "J-2: the keyboard's place back on her day (it fell to the page's body)");
  assert.deepStrictEqual([r.i1.note, r.i1.anUp], [false, false], "I-1: the note gone as her card opens, the tab bar given back (it stayed over the card)");
  assert.ok(r.i2.reps.includes(r.i2.d24) && r.i2.done === "Copy 4 Workouts" && r.i2.times === "2 times", "End After 4 times to 2, then a new date: every date repeats twice, the new one's repeat with it (his redesign of 20 Dec 2026): " + JSON.stringify(r.i2));
  assert.deepStrictEqual([r.i3.view, r.i3.id, r.i3.back], ["client", "c2", "Jane Smith"], "I-3: Back named for her page (it said Templates)");
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 6 (19 Dec 2026; each fixed) ----------
const near = (a, b, d = 1) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= d;
for (const [why, root, size] of [["his phone's size", "light", "402x874"], ["a 375 phone", "light", "375x812"], ["his Mac", "light", "1280x800"], ["his phone's size, the largest Text Size", "24", "402x874"]]) test("v387 check round 6 (" + why + "): K-2 the note on a child's page (two tabs) keeps a whole bar's width beside the +; K-1 a press begun on it and let go off it leaves it; L-3 it follows her tab bar and goes with her page however it is left; L-4 in the middle with no round + at the foot; L-2 next year's day alone too long ends in \"…\", and the name goes rather than show a sliver", () => {
  const r = run("r6", root, size), wide = (k) => Math.max(21, k.tabbar.r - 280);
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.kid.tabs, r.kid.made], [2, 3], "her page has two tabs; the two copies were made");
  assert.ok(near(r.kid.note.r, r.kid.add.r) && r.kid.note.l < r.kid.tabbar.l - 20 && r.kid.note.l >= 20 && near(r.kid.note.b, Math.min(r.kid.tabbar.t, r.kid.add.t) - 10, 2), "K-2, and v389 (above the glass bar): over her dock to the round +'s right edge, wider than her two tabs to the left, never nearer the edge than 21, 10 points above the bar (it took her two tabs' 188 points): " + JSON.stringify([r.kid.note, r.kid.tabbar, r.kid.add]));
  if (root === "light" && size !== "375x812") assert.ok(!r.kid.whoCut && r.kid.name && !r.kid.name.cut && !r.kid.tail.cut, "K-2: who and what whole (it read \"Added t…\" over \"U… · 2 days\"): " + JSON.stringify(r.kid));
  assert.ok(r.kid.name ? r.kid.name.w >= 2 * r.kid.em - 0.5 : r.kid.tight && !/^ ·/.test(r.kid.tail.text), "L-2: the name shows two letters at least, or goes with its \" · \": " + JSON.stringify([r.kid.name, r.kid.tail.text]));
  assert.ok(r.kid.read, "L-2: the name, in sight or not, is there for VoiceOver");
  assert.ok(r.kid.tail.r <= r.kid.box.r + 0.5 && !r.kid.tail.cut, "L-2: the count whole (at the largest Text Size it was cut to \"· 8 da\"): " + JSON.stringify([r.kid.tail, r.kid.box]));
  assert.deepStrictEqual([r.k1.slidOff, r.k1.view, r.k1.elsewhere], [true, "client:k1", false], "K-1: a press on Show slid off and let go elsewhere leaves the note (it went); a click elsewhere then takes it away");
  assert.ok(near(r.three.note.r, r.three.add.r) && r.three.note.l <= r.three.tabbar.l + 1 && r.three.note.l >= Math.min(r.three.tabbar.l, 21) - 1 && (root !== "light" || near(r.three.note.l, r.three.tabbar.l)), "J-1 kept: three tabs, the note over the tab bar and the +, wider to the left only when its words ask for more (round 8, P-2: the largest Text Size): " + JSON.stringify([r.three.note, r.three.tabbar, r.three.add]));
  assert.ok(near(r.two.note.r, r.two.add.r) && r.two.note.l < r.two.tabbar.l - 20, "L-3: her tab bar losing a tab with no resize (a sync's redraw), the note follows it (it kept the three-tab box): " + JSON.stringify([r.two.note, r.two.tabbar, r.two.add]));
  assert.deepStrictEqual([r.plan.page, r.plan.up, r.plan.anUp], ["vPlanAccess", false, false], "L-3: Enter on her package card opens Plan & Access and the note goes with her page, the tab bar given back (it stayed up there, at the old place)");
  assert.ok(r.cv.mid && !r.cv.plus && near(r.cv.note.l, r.cv.vw - r.cv.note.r), "L-4: his Client view of a workout, no round + at the foot: the note in the middle (it kept 95 points for a +): " + JSON.stringify([r.cv.note, r.cv.vw]));
  for (const t of r.tpl) {
    assert.ok(t.tail.r <= t.box.r + 0.5 && (!t.tail.cut || t.tail.ellipsis === "ellipsis"), "L-2: next year's day inside the line, ending in \"…\" when it alone is too long (it was cut mid-word, \"· from Mon, Jan 4, 20\"): " + JSON.stringify([t.line, t.tail, t.box]));
    assert.ok(t.name ? t.name.w >= 2 * t.em - 0.5 : t.tight && !/^ ·/.test(t.tail.text), "L-2: no sliver of the name before the \" · \" (at the usual Text Size on a 375 phone a sliver of \"W\" showed): " + JSON.stringify([t.line, t.name, t.tail.text]));
    assert.ok(t.read && t.what.startsWith(t.line + " · "), "L-2: out of sight, the name is still there for VoiceOver: " + JSON.stringify([t.line, t.what, t.read]));
  }
  assert.deepStrictEqual(r.errors, []);
});
test("v387 check round 6, L-3 (his Mac set to show scroll bars always): her page grows past the window while the note shows, a scroll bar comes with no resize: the note follows her tab bar", () => {
  const r = run("r6-sb", "light", "1280x800", "sb");
  assert.ok(!r.error, r.error);
  assert.ok(r.long.vw < r.short.vw, "the scroll bar came: " + JSON.stringify([r.short.vw, r.long.vw]));
  assert.ok(near(r.short.note.l, r.short.tabbar.l) && near(r.short.note.r, r.short.add.r), "before: " + JSON.stringify([r.short.note, r.short.tabbar, r.short.add]));
  assert.ok(near(r.long.note.l, r.long.tabbar.l) && near(r.long.note.r, r.long.add.r), "after: the note's edges the dock's again, the tab bar's left and the +'s right (it stayed 7.5 points off): " + JSON.stringify([r.long.note, r.long.tabbar, r.long.add]));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 7 (19 Dec 2026; each fixed) ----------
for (const [why, root, size] of [["his phone's size", "light", "402x874"], ["a 375 phone", "light", "375x812"], ["the smallest phone, the largest Text Size", "24", "375x667"], ["his Mac", "light", "1280x800"]]) test("v387 check round 7 (" + why + "): M-1 a sync's redraw that moves the page with no go() takes the note away with its page, a redraw of the same page keeps it; N-1 a name too long for the note gives way to the first name in sight (VoiceOver reads the whole); N-4 a shorter day before the name goes or the day ends in \"…\"; N-5 the note ends 14 before the round +", () => {
  const r = run("r7", root, size);
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.wBefore.up, r.wBefore.view], [true, "training:t1"], "the note over the workout copied");
  assert.deepStrictEqual([r.wAfter.up, r.wAfter.anUp, r.wAfter.note], [false, false, false], "M-1: the workout gone on his other device, the page moved: the note went with it (it stayed over the next page): " + JSON.stringify(r.wAfter));
  assert.deepStrictEqual([r.cBefore.up, r.cBefore.view], [true, "client:c2"], "the note over Bob's page");
  assert.deepStrictEqual([r.cAfter.up, r.cAfter.anUp, r.cAfter.view], [false, false, "clients:"], "M-1: his record gone, the Clients page: no note, the tab bar back (it stayed, in the middle over the search, its Show doing nothing): " + JSON.stringify(r.cAfter));
  assert.deepStrictEqual([r.same.up, r.same.anUp, r.same.view], [true, true, "client:c1"], "M-1: two redraws of the same page keep it");
  assert.strictEqual(r.kid.read, "Added to Emma Clark", "N-1: VoiceOver reads the whole name");
  if (size === "1280x800") assert.deepStrictEqual([r.kid.seen, r.kid.short], ["Added to Emma Clark", false], "N-1: the whole name where it fits");
  else if (root === "light") assert.ok(!r.kid.whoCut && (r.kid.seen === "Added to Emma Clark" || r.kid.seen === "Added to Emma" || (r.kid.wrap && r.kid.lines[0].trim() === "Added to" && /^Emma/.test(r.kid.lines[1]))), "N-1: her name never cut: the whole name where it fits (v389: above her dock the note is as wide as her tabs and +, and it fits), else her first name, or (round 10) two lines (a child's page on a phone read \"Added to Emm…\"): " + JSON.stringify(r.kid));
  for (const x of [r.kid, ...r.tpl]) {
    assert.ok(!x.tailCut, "N-4: the day or count whole (\"from Mon, J…\"): " + JSON.stringify([x.what, x.tail]));
    assert.ok(x.name ? !x.name.cut || x.name.w >= 2 * x.em - 0.5 : x.tight && !/^ \u00b7/.test(x.tail), "the name whole, or two letters at least, or out of sight with its \" · \": " + JSON.stringify([x.what, x.name, x.tail]));
  }
  const week = r.tpl[0];
  if (root === "light") assert.ok(week.name && !week.name.cut && week.what.startsWith("Week 1 · from "), "N-4: next year's week keeps its name whole with a shorter day (it read \"We… · from Mon, Jan 4, 2027\"): " + JSON.stringify(week));
  if (size === "1280x800") assert.ok(near(r.coach.note.r + 14, r.coach.add.l) && near(r.coach.note.r - r.coach.note.l, 400), "N-5: on his Mac the note ends 14 before the round + (it sat at the column's left, 178 from it): " + JSON.stringify([r.coach.note, r.coach.add]));
  else assert.ok(near(r.coach.note.l, 21) && near(r.coach.note.r + 14, r.coach.add.l), "on a phone its own place, 21 in and 14 before the +: " + JSON.stringify([r.coach.note, r.coach.add]));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 8 (19 Dec 2026; each fixed) ----------
for (const [why, root, size] of [["his phone's size", "light", "402x874"], ["a 375 phone, Text Size two steps up", "20", "375x812"], ["a 440 phone, the largest Text Size", "24", "440x956"], ["an iPad, the largest Text Size", "24", "820x1180"], ["his Mac", "light", "1280x800"], ["an iPhone SE, the largest Text Size (round 10, T-1)", "24", "375x667"], ["the smallest phone (round 10, T-1)", "light", "320x568"], ["the smallest phone, Text Size four steps up (round 11, V-2)", "21.65", "320x568"]]) test("v387 check round 8 (" + why + "): ten names on the Templates page, a grown-up's page and a child's: P-1 the first name only where the whole one does not fit, measured in fractional points; P-2 over a client's page the note grows to the left before a name gives way; P-3 a resize writes no words; P-4 a day a year on keeps its year; P-5 the + and the note above a taller Unsaved changes bar; O-1, O-1b the note goes with its client or Open's workout", () => {
  const r = run("r8", root, size);
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.sweep.length, 30, "ten names on three pages");
  for (const s of r.sweep) {
    const at = s.page + ", " + s.client + ": " + JSON.stringify(s);
    assert.ok(!s.stale, "each note starts from the whole words (a second note kept the first one's marks): " + at);
    assert.ok(s.short ? s.wholeOver : !s.whoOver || !s.client.includes(" "), "P-1: the first name only where the whole one does not fit, and the whole one never cut (\"Added to Liam Anders…\" where \"Added to Liam\" fits): " + at);
    assert.ok(!s.whoOver || (s.wrap && s.short), "R-1: where even the first name has no room on one line, two lines (it read \"Added to …\"); a line in \"…\" only where the first name has no room on its own line: " + at);
    if (s.wrap) assert.ok(s.lines.length === 2 && s.lines[0].trim() === "Added to", "T-1: \"Added to\" alone over the name, never broken inside a word (\"Added to Ana\" over \"Lucia\"): " + at);
    assert.strictEqual(s.whoRead.trim(), "Added to " + s.client, "VoiceOver reads the whole name: " + at);
    assert.ok(!s.whoClip, "nothing of the first line cut off at its foot: " + at);
    assert.strictEqual(s.tailRead, s.full, "R-3: VoiceOver hears the whole day, whatever form is in sight (it heard \"12/20/27\"): " + at);
    if (s.page !== "templates" && s.short) assert.ok(s.note.l <= s.edge + 1, "P-2: over a client's page the note grows to the left, as far as its own place's edge, before a name gives way: " + at);
    assert.ok(!s.tailOver || s.twrap, "the day or count whole, on two lines where even its shortest form has no room on one: " + at);
    assert.ok(!s.tailClip, "nothing of the day cut off at its foot: " + at);
    assert.ok(!s.twrap || !/\S \S/.test(s.tail.replace(/^\s*(\u00b7\s*)?from /, "")), "V-2: wrapping, the day in one piece (\"from Jan\" over \"14\"): " + at);
    assert.ok(!s.l1Over, "V-3: \"Added\" never clipped (\"Addec\"): " + at);
    assert.strictEqual(String(s.hookWhat).replace(/\u00a0/g, " "), s.page === "templates" ? "Push Chest" + s.full : "Upper body \u00b7 8 days", "U-2: the test hook's words are the words VoiceOver reads: " + at);
    assert.ok(s.tight || !s.name || s.name.need <= s.name.box + 0.05 || s.name.box >= 2 * s.em - 0.5, "the template's name whole, or two letters of it at least: " + at);
  }
  assert.strictEqual(r.p3.writes, 0, "P-3: a resize with nothing changed writes no words into the note, a live region (it wrote the same words again)");
  assert.ok((!r.p4.tailOver || r.p4.twrap) && new RegExp(r.p4.ahead.slice(0, 4) + "|/" + r.p4.ahead.slice(2, 4) + "$").test(r.p4.tail), "P-4: a week from a day a year on keeps its year (\"from Dec 20\" read as tomorrow): " + JSON.stringify(r.p4));
  assert.ok(!r.v2.tailOver || r.v2.twrap, "the near week's day whole: " + JSON.stringify(r.v2));
  assert.ok(!r.v2.twrap || !/\S \S/.test(r.v2.tail.replace(/^\s*(\u00b7\s*)?from /, "")), "round 11, V-2: wrapping, the day in one piece (\"from Jan\" over \"14\"): " + JSON.stringify(r.v2));
  assert.ok(near(r.p5.bar - r.p5.plus, 14) && near(r.p5.bar - r.p5.note, 14), "P-5: the round + and the note 14 above the Unsaved Changes bar, however tall the Text Size makes it (they sat 79 from the foot, over Save Template): " + JSON.stringify(r.p5));
  assert.deepStrictEqual([r.o1.before.up, r.o1.after.up, r.o1.after.anUp], [true, false, false], "O-1: over History, the note's client deleted on his other device: a sync's redraw takes the note away (it stayed, its Show doing nothing)");
  assert.deepStrictEqual([r.o1b.before.go, r.o1b.after.up, r.o1b.after.anUp], ["Open", false, false], "O-1b: Open's workout deleted on his other device: the note goes (older, since v333)");
  assert.deepStrictEqual(r.errors, []);
});
test("v387 check round 8, O-2: Back from Show to History lands where History was scrolled, and the Back after it on her page where that was (it came back at the top)", () => {
  const r = run("r8-hist", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.ok(r.target.y > 600 && r.target.rows === 30, "History scrolled down its 30 rows: " + JSON.stringify(r.target));
  assert.deepStrictEqual([r.before.open, r.before.note, r.shown.back], ["history", true, "History"], "the note over History, Show, Back says History");
  assert.ok(r.back.open === "history" && near(r.back.y, r.target.y, 2), "Back: History where it was: " + JSON.stringify([r.back, r.target.y]));
  assert.ok(r.back2.view === "client" && r.back2.id === "c1" && near(r.back2.y, r.target.under, 2), "then her page where it was under History: " + JSON.stringify([r.back2, r.target.under]));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 9 (19 Dec 2026; each fixed) ----------
for (const [why, root, size] of [["his phone's size", "light", "402x874"], ["the smallest phone, the largest Text Size", "24", "375x667"]]) test("v387 check round 9 (" + why + "): R-2 a Text Size changed while the note shows fits it again; Q-3 a day eleven months on keeps its year, in its shortest form too; Q-1 the home indicator's room changing alone under the Unsaved changes bar keeps the + and the note 14 above it", () => {
  const r = run("r9", root, size);
  assert.ok(!r.error, r.error);
  assert.ok(!r.r2.at24.over || r.r2.at24.wrap, "R-2: on one line, or on two: " + JSON.stringify(r.r2));
  assert.deepStrictEqual([r.r2.at24.short, r.r2.at24.wrap, r.r2.at24.clip], [r.r2.fresh.short, r.r2.fresh.wrap, false], "R-2: after the Text Size changed, the words as a fresh note at that size has them, nothing cut (it kept the smaller size's words, cut): " + JSON.stringify(r.r2));
  assert.ok(r.r2.at24.note.h > r.r2.at16.note.h, "the note grew with the larger words: " + JSON.stringify(r.r2));
  assert.ok(!r.q3.tailOver && new RegExp(r.q3.far.slice(0, 4) + "|/" + r.q3.far.slice(2, 4) + "$").test(r.q3.tail), "Q-3: a day eleven months on keeps its year (\"from Nov 29\" read as last month): " + JSON.stringify(r.q3));
  for (const k of ["at0", "at34", "back0"]) assert.ok(near(r.q1[k].bar - r.q1[k].plus, 14) && near(r.q1[k].bar - r.q1[k].note, 14), "Q-1: 14 above the Unsaved Changes bar as the home indicator's room comes and goes (20 over it, then 48 above it): " + k + " " + JSON.stringify(r.q1));
  assert.deepStrictEqual(r.errors, []);
});
test("v387 check round 9, Q-2: a copy to her own self from her History: Back lands History where it was, and the Back after it her page where it was under History (her month folding moved it again)", () => {
  const r = run("r8-hist", "light", "402x874", "self");
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.shown.id, "c1", "Show: her own page");
  assert.ok(r.back.open === "history" && near(r.back.y, r.target.y, 2), "Back: History where it was: " + JSON.stringify([r.back, r.target.y]));
  assert.ok(r.back2.view === "client" && r.back2.id === "c1" && near(r.back2.y, r.target.under, 2), "then her page where it was: " + JSON.stringify([r.back2, r.target.under]));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 10 (19 Dec 2026; each fixed) ----------
for (const [why, root, size] of [["the smallest phone, the largest Text Size", "24", "320x568"], ["an iPhone SE, the largest Text Size", "24", "375x667"]]) test("v387 check round 10 (" + why + "): T-3 the button and the words in its place keep one line each, so nothing moves as a day is ticked and Repeat picked; S-1 a day of this year more than half a year away keeps its year", () => {
  const r = run("r10", root, size);
  assert.ok(!r.error, r.error);
  const [open, scrolled, ticked, eight] = r.t3;
  assert.ok(open.hint && scrolled.hint && !ticked.hint && !eight.hint, "the words, then the button: " + JSON.stringify(r.t3));
  assert.ok(eight.endH > 0 && near(scrolled.foot, ticked.foot) && near(ticked.foot, eight.foot - eight.endH) && near(scrolled.grid, ticked.grid) && near(ticked.grid, eight.grid), "T-3: the foot keeps its height and the days stay under the finger as a day is ticked, and Every Week with End After 8 times adds only End After's own row, as Apple's End Repeat (they jumped 39 points): " + JSON.stringify(r.t3));
  assert.ok(r.t3.every((x) => !x.cut), "nothing in \"…\": " + JSON.stringify(r.t3));
  assert.ok((eight.text === "Copy 24 Workouts" && eight.label === null) || eight.label === "Copy 24 Workouts", "VoiceOver hears the button's whole words: " + JSON.stringify(eight));
  assert.deepStrictEqual([r.u1.up, r.u1.text, r.u1.label], [true, "Done", null], "round 11, U-1: a package's Starts picker after a shortened Copy: VoiceOver hears Done (it heard \"Copy 24 Workouts\"): " + JSON.stringify(r.u1));
  if (r.s1.far) {
    assert.ok(new RegExp(r.s1.far.slice(0, 4) + "|/" + r.s1.far.slice(2, 4) + "$").test(r.s1.seen), "S-1: a day of this year more than half a year away keeps its year in sight (\"from Dec 28\" read as last week's): " + JSON.stringify(r.s1));
    assert.ok(r.s1.read.includes(r.s1.far.slice(0, 4)), "and VoiceOver hears its year: " + JSON.stringify(r.s1));
  }
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 12 (19 Dec 2026; each fixed) ----------
test("v387 check round 12 (his phone's size): W-1 a skipped or finished workout with no name and nothing in it takes one day; X-1 days ticked: a pull, a tap on the dim or the X asks first (v389), Discard Changes closes; X-2 another year's day is heard with its year; W-2 Back to a workout whose record shut meanwhile lands on her page", () => {
  const r = run("r12", "light", "402x874");
  assert.ok(!r.error, r.error);
  for (const k of ["skipped", "finished", "todo"]) assert.deepStrictEqual(r.w1[k], { multi: false, foot: false }, "W-1: an empty " + k + " workout: the one-day picker (several days made empty copies that stayed in her app): " + JSON.stringify(r.w1));
  const Q = "Discard the dates you picked?";
  assert.deepStrictEqual(r.x1.pulled, { up: true, picks: 2, asked: Q }, "X-1, and v389 (the owner's pick, \"Yes ask if Apple asks\"): a pull down with dates picked springs back and asks, as Apple's (it threw the days away; v387 only sprang back): " + JSON.stringify(r.x1));
  assert.deepStrictEqual(r.x1.dimmed, { up: true, picks: 2, asked: null }, "a tap elsewhere: the question goes, the dates kept: " + JSON.stringify(r.x1));
  assert.deepStrictEqual(r.x1.dimAsks, { on: "datePick", up: true, picks: 2, asked: Q }, "a tap on the dim asks too (an iPad's window: on a phone the card stands at the screen's very top): " + JSON.stringify(r.x1));
  assert.deepStrictEqual(r.x1.xAsks, { up: true, picks: 2, asked: Q }, "the X asks (v387's Cancel closed them unasked): " + JSON.stringify(r.x1));
  assert.strictEqual(r.x1.cancelled.up, false, "Discard Changes closes");
  assert.ok(r.x2 && r.x2.label.includes(String(r.x2.y)), "X-2: a day of another year is heard with its year (\"December 21\" came three times): " + JSON.stringify(r.x2));
  assert.deepStrictEqual([r.w2.shown.id, r.w2.back.view, r.w2.back.id, r.w2.back.alert], ["c2", "client", "k1", false], "W-2: Back after her record shut lands on her page, with no refusal (it tried her workout and lost its way): " + JSON.stringify(r.w2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 13 (19 Dec 2026; each fixed) ----------
test("v387 check round 13, Y-1: an empty template's Use for client takes one day, from the Templates list and from its own page; a template with something in it takes several", () => {
  const r = run("r13", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.y1, { list_te: { multi: false }, list_tf: { multi: true }, list_tn: { multi: false }, list_tp0: { multi: false }, page_te: { multi: false }, page_tf: { multi: true } }, "Y-1, AA-1: a template with nothing in it one day, numbered (\"Workout 4\") or named, from the list and its own page (several days left workouts with nothing in them in her app): " + JSON.stringify(r.y1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 14 (19 Dec 2026; each fixed) ----------
test("v387 check round 14, AB-2: a date selected is heard as repeating only while it repeats (Repeat back to Never; its repeat past the last month drawn); the date its repeat falls on is heard as any other (his redesign of 20 Dec 2026)", () => {
  const r = run("r14", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.ok(/, repeats every week/.test(r.ab2.both) && r.ab2.bLabel && !/repeat/i.test(r.ab2.bLabel), "Every Week: the date Selected says so, its repeat's date says nothing of it: " + JSON.stringify(r.ab2));
  assert.ok(r.ab2.off && !/repeats/.test(r.ab2.off), "AB-2: Repeat back to Never: no longer \"repeats every week\" (the button makes one copy): " + JSON.stringify(r.ab2));
  assert.strictEqual(r.ab2.done, "Copy Workout", "one copy");
  assert.ok(r.ab2.month === r.ab2.last.slice(0, 7) && r.ab2.lastLabel && r.ab2.lastLabel.pressed === "true" && /, repeats every week/.test(r.ab2.lastLabel.label), "the last day drawn, Selected, Every Week: its repeat past the last month is made, so it is heard as repeating (check round 46, CE-4): " + JSON.stringify(r.ab2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 15 (19 Dec 2026; each fixed) ----------
test("v387 check round 15: AC-1 a workout named but with nothing in it (\"Workout 4\", as an empty template makes) takes one day; AD-1 the several days start on today for the keyboard; AC-2 a template page's Use for client is refused before the days open while an earlier pick's move waits for Save template", () => {
  const r = run("r15", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.ac1, { numbered: { multi: false }, named: { multi: false } }, "AC-1: nothing in it, whatever its name: one day (several made copies with nothing in them that stayed in her app): " + JSON.stringify(r.ac1));
  assert.ok(r.ad1.multi && (r.ad1.month !== r.ad1.today.slice(0, 7) || r.ad1.day === r.ad1.today), "AD-1: the keyboard's place on today (it was Cancel, an Enter cancelling): " + JSON.stringify(r.ad1));
  assert.deepStrictEqual([r.ac2.picker, r.ac2.nudged, r.ac2.pending], [false, true, true], "AC-2: no days open, the Unsaved changes bar nudged, the earlier move still waiting (the days were ticked, then thrown away): " + JSON.stringify(r.ac2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 16 (19 Dec 2026; each fixed) ----------
test("v387 check round 16 (his phone's size): AE-1 a workout or template emptied on his other device meanwhile takes one day; AF-2 Use for client is refused at once while an earlier pick's move waits; AF-5 the several days are described by their words", () => {
  const r = run("r16", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.ae1.copy, { made: 1, view: "training", opened: true }, "AE-1: two days ticked, the workout emptied meanwhile: one copy, opened (several copies with nothing in them): " + JSON.stringify(r.ae1));
  assert.deepStrictEqual(r.ae1.use, { multi: false }, "AE-1: the template emptied while its client list was open: one day: " + JSON.stringify(r.ae1));
  assert.deepStrictEqual(r.af2, { list: false, nudged: true, picker: false, pending: true }, "AF-2: the list never opens, the Unsaved changes bar hops at once, the earlier move still waits (each client hopped the bar out of sight, no word why): " + JSON.stringify(r.af2));
  assert.deepStrictEqual([r.ag1.open, r.ag1.closed, r.ag1.again], [true, { list: false, nudged: false }, { list: false, nudged: true }], "round 17, AG-1: the list open as a move came to wait: Use closes it, and then refuses (it hopped the bar and never closed): " + JSON.stringify(r.ag1));
  assert.deepStrictEqual([r.af5.multi, r.af5.one], ["dpHint", null], "AF-5: VoiceOver hears the several days' words as they open; a one-day picker has none: " + JSON.stringify(r.af5));
  assert.deepStrictEqual(r.errors, []);
});
for (const size of ["844x390", "667x330"]) test("v387 check round 16 (a phone on its side, " + size + "): AF-6 a finger dragged up over the days scrolls the sheet, so the button comes within reach; AF-4 Repeat's menu reaches its last row", () => {
  const r = run("r16", "light", size);
  assert.ok(!r.error, r.error);
  assert.ok(r.af6.after.top > r.af6.before.top + 50, "AF-6: the sheet scrolled under the finger (only the title strip moved it): " + JSON.stringify(r.af6));
  assert.ok(r.ah1.chip && r.ah1.after.top > r.ah1.before.top + 50, "round 17, AH-1: a drag that starts on a workout's chip scrolls the sheet too: " + JSON.stringify(r.ah1));
  assert.strictEqual(r.reopen.top, 0, "round 17: the days opened again after a scroll start at the sheet's top (older, every day picker: the title out of sight): " + JSON.stringify(r.reopen));
  assert.ok(r.af4 && r.af4.scrolls && r.af4.rowTop >= 0 && r.af4.rowBottom <= r.af4.vh + 0.5, "AF-4: the menu scrolls and its last row, \"Every Month\", comes on screen (it sat past the screen's foot): " + JSON.stringify(r.af4));
  assert.deepStrictEqual(r.errors, []);
});
for (const size of ["1280x600", "844x390"]) test("v387 check round 16, AF-1, and round 17, AG-2 (" + size + ", the clock set to May 31, 2027: today in a month's sixth week): opened by a mouse the sheet stays at its top; opened from the keyboard, the keyboard's place on today, clear of the pinned foot (it sat under Repeat, an Enter ticking a day no one could see)", () => {
  const r = run("r16-today", "light", size, "today=2027-05-31");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.ag2, { up: true, top: 0 }, "AG-2: opened by a mouse, the sheet at its top (it opened scrolled, its title out of sight): " + JSON.stringify(r.ag2));
  assert.ok(r.af1.day === r.af1.today && (r.af1.pinned !== "sticky" || r.af1.bottom <= r.af1.footTop + 0.5) && r.af1.bottom <= (size === "844x390" ? 390 : 600) + 0.5, "AF-1: " + JSON.stringify(r.af1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 18 (19 Dec 2026; fixed) ----------
test("v387 check round 18, AI-1 (his Mac, a mouse, a template's own page): a press on Repeat as the days come up, a double press's second, opens no menu; a press after the days have settled does", () => {
  const r = run("r18", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.ai1.days, r.ai1.multi, r.ai1.early, r.ai1.later], [true, true, false, true], "AI-1: from a template page's own client list, Repeat as every other control on the days (its menu opened unasked over them): " + JSON.stringify(r.ai1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 19 (19 Dec 2026; each fixed) ----------
test("v387 check round 19 (the smallest phone, the largest Text Size): AL-1 a press on the month arrow as the days come up turns no month; AL-3 a touch on the days with Repeat's menu up closes the menu and slides nothing; AL-2 VoiceOver hears the whole words of the hint and the line where shorter ones are in sight", () => {
  const r = run("r19", "24", "320x568");
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.al1.month, r.al1.today, "AL-1: a double press's second on \u203a as the days come up: the month unturned (they opened on next month): " + JSON.stringify(r.al1));
  assert.notStrictEqual(r.al1.later, r.al1.today, "a press once the days have settled turns it: " + JSON.stringify(r.al1));
  assert.deepStrictEqual([r.al3.menu, r.al3.after.menu, r.al3.after.month], [true, false, r.al3.month], "AL-3: the menu closed, the months where they were (they slid under the menu): " + JSON.stringify(r.al3));
  assert.ok(r.al2.hint.read === "Select Days to Copy To" && r.al2.hint.seen.length <= r.al2.hint.read.length, "AL-2: the hint whole for VoiceOver: " + JSON.stringify(r.al2));
  assert.deepStrictEqual([r.al2.line.read, r.al2.line.seen], ["", ""], "AL-2 (v389, the owner's pick B): no line under the month, so nothing of it to hear: " + JSON.stringify(r.al2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 20 (19 Dec 2026; fixed) ----------
test("v387 check round 20, AM-1 (his Mac, a trackpad): Repeat's menu up, two fingers swiping sideways on the days close the menu and slide no month under it", () => {
  const r = run("r20", "light", "1280x900", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.am1.menu, r.am1.after.menu, r.am1.after.month], [true, false, r.am1.month], "AM-1: the menu closed, the month where it was (the months slid under the open menu): " + JSON.stringify(r.am1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 21 (19 Dec 2026; fixed) ----------
test("v387 check round 21, AO-1: a finger on the note's Show as its 5 seconds run out keeps the note until the lift, and Show shows the copies (the note went under the finger and the tap switched her page's tab); a press slid off starts its seconds again at the lift; AP-1: a tap on its words takes it away, her tab bar back", () => {
  const r = run("r21");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.ao1.during.note, r.ao1.after.view, r.ao1.after.tab, r.ao1.after.note], [true, "client/c2", "workouts", false], "AO-1: the note held under the finger, then Show: Bob's page (it lost the note and opened her Coaching tab): " + JSON.stringify(r.ao1));
  assert.deepStrictEqual([r.ao1.slid.held.note, r.ao1.slid.lifted.note, r.ao1.slid.later.note, r.ao1.slid.later.anUp, r.ao1.slid.later.tab], [true, true, false, false, "workouts"], "a press on the words slid off before the lift: the note stays while pressed and a while after the lift, then goes with her tab bar back: " + JSON.stringify(r.ao1.slid));
  assert.deepStrictEqual([r.ap1.before.note, r.ap1.after.note, r.ap1.after.anUp, r.ap1.after.tab], [true, false, false, "workouts"], "AP-1: a tap on the words takes the note away and gives her tab bar back, a double tap's second eaten (the tabs stayed hidden, each tap holding the note longer): " + JSON.stringify(r.ap1));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 21, AP-1 on his Mac: the note that comes up under a resting pointer (where Copy was clicked) goes after its seconds; one the mouse is brought to waits until it leaves; a click on its words takes it away, her tab bar back", () => {
  const r = run("r21-mac", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.rest.up.note, r.rest.later.note, r.rest.later.anUp], [true, false, false], "AP-1: under the resting pointer it goes after 5 s (a drift of a point kept it, her tabs hidden, for as long as the pointer stayed): " + JSON.stringify(r.rest));
  assert.deepStrictEqual([r.brought.held.note, r.brought.left.note, r.brought.later.note], [true, true, false], "brought to it, it waits (v333), and goes 5 s after the pointer leaves: " + JSON.stringify(r.brought));
  assert.deepStrictEqual([r.click.note, r.click.anUp, r.click.tab], [false, false, "workouts"], "AP-1: a click on its words takes it away (it did nothing): " + JSON.stringify(r.click));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 22 (19 Dec 2026; each fixed: the note's holds rebuilt as one rule) ----------
test("v387 check round 22 on a phone: AQ-3 a slow double press on Copy, its second begun in the eaten window and lifted after it on the note that came up under it, leaves the note; AQ-4 two fingers in the eaten window, one on the note, leave it to go on time", () => {
  const r = run("r22");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.aq3.hit, r.aq3.after.note], [true, true], "AQ-3: the second press landed on the note's words and the note stays (it was taken away as a tap on its words): " + JSON.stringify(r.aq3));
  assert.deepStrictEqual([r.aq4.lifted.note, r.aq4.later.note], [true, false], "AQ-4: up at the lift, gone on time after it (the second finger took the first one's press away, and the note stayed for good): " + JSON.stringify(r.aq4));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 22 on his Mac: AR-1/AQ-1 the note that came up under the resting pointer is held once the pointer moves over it onto Show, and Show shows the copies; AQ-2 a press on Show taken back (slid off, let go there) runs its seconds again", () => {
  const r = run("r22-mac", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.ar1.held.note, r.ar1.after.view, r.ar1.after.tab], [true, "client/c2", "workouts"], "AR-1/AQ-1: held past its 5 seconds once moved onto Show, then Bob's page (it went at 5 s and the click switched her tab): " + JSON.stringify(r.ar1));
  assert.deepStrictEqual([r.aq2.lifted.note, r.aq2.later.note], [true, false], "AQ-2: kept at the take-back (K-1), gone on time after it (Chrome's focus on Show at the press kept it up for good): " + JSON.stringify(r.aq2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 23 (19 Dec 2026; each fixed) ----------
test("v387 check round 23 on a phone, AS-1: a slow double press on Copy whose second press lands on Show shows nothing; a slow double tap on the note's words over her page switches nothing on the tab bar that comes back under it", () => {
  const r = run("r23");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.as1.onDone, r.as1.onShow, r.as1.after.view, r.as1.after.note], [true, true, "training/t1", true], "AS-1: the second press on Show, begun in the eaten window: the page stays, the note too (it opened Bob's page): " + JSON.stringify(r.as1));
  assert.deepStrictEqual([r.as1b.after.view, r.as1b.after.tab], ["client/c1", "workouts"], "AS-1: the second tap lands on her page under the note (v389: above her tab bar, the bar in sight; v387 hid it under the note): her tab unchanged, nothing opened (it switched): " + JSON.stringify(r.as1b));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 23 on his Mac: AS-2 a Control-click on the note holds nothing, so it goes on time though the menu keeps the release; AS-3 a press begun beside Show and let go on Show leaves the note (it took it away)", () => {
  const r = run("r23-mac", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.as2.left.note, r.as2.later.note], [true, false], "AS-2: up as the mouse leaves, gone 5 s after (it stayed up for good, her tabs hidden): " + JSON.stringify(r.as2));
  assert.deepStrictEqual([r.as3.gapHit, r.as3.after.note, r.as3.after.view], ["addedNote", true, "client/c1"], "AS-3: begun on the note beside Show, let go on Show: the note stays, nothing shown: " + JSON.stringify(r.as3));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 24 (19 Dec 2026; fixed) ----------
test("v387 check round 24 on a phone, a slow double press (its second begun in the eaten window at the same place, let go after it): AU-2 on Copy's end over her page makes nothing with the round + under it; AU-1 on Show switches no tab on the page it brings; on a template's Open opens no Skip question on the new workout", () => {
  const r = run("r24");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.au2.after.view, r.au2.after.jane, r.au2.after.note], ["client/c1", r.au2.before.jane, true], "AU-2: the second press on the round + made no workout for her (it made and opened one): " + JSON.stringify(r.au2));
  assert.deepStrictEqual([r.au1.after.view, r.au1.after.tab], ["client/c2", "workouts"], "AU-1: Show brings Bob's page, the second tap switches no tab (it opened Coaching): " + JSON.stringify(r.au1));
  assert.deepStrictEqual([r.au2.hit.reached.length, r.au1.hit.reached.length], [1, 1], "the second press's click reaches nothing, the first's alone does: " + JSON.stringify([r.au2.hit, r.au1.hit]));
  assert.deepStrictEqual([r.open.words, r.open.after.view.startsWith("training/"), r.open.after.skip, r.open.hit.reached], ["Open", true, false, ["addedGo"]], "AU-1: Open brings the new workout, and the second tap's click reaches nothing under it there (Skip workout, the row that adds an exercise; Skip's question opened): " + JSON.stringify(r.open));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 25 (19 Dec 2026; fixed) ----------
test("v387 check round 25 on his Mac: AW-1 a tablet pen's side button on the note holds nothing, so it goes on time though its menu keeps the release; VoiceOver's focus on Show (no key, no press) holds the note until it leaves, as round 20 did", () => {
  const r = run("r25-mac", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.aw1.note, r.aw1.anUp], [false, false], "AW-1: gone after 5 s, her tabs back (it stayed up for good): " + JSON.stringify(r.aw1));
  assert.deepStrictEqual([r.vo.held.note, r.vo.left.note, r.vo.later.note], [true, true, false], "held while the focus is on Show, gone 5 s after it leaves (it went at 5 s under VoiceOver): " + JSON.stringify(r.vo));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 26 (19 Dec 2026; fixed) ----------
test("v387 check round 26, AY-1: a finger held on Show over a second, begun in the eaten window after Copy (Chrome gives Show the focus at the lift): the note goes on time after the lift (it stayed up for good, taken for the keyboard's place)", () => {
  const r = run("r26");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.ay1.lifted.note, r.ay1.later.note], [true, false], "AY-1: " + JSON.stringify(r.ay1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 27 (19 Dec 2026; fixed) ----------
test("v387 check round 27, BB-1: Show over her own page (a copy from the preview to her, two days) moves only the week: her package line stays where it was (it slid out from nothing, as a page opened anew)", () => {
  const r = run("r27");
  assert.ok(!r.error, r.error);
  assert.ok(r.settled > 0 && r.before === r.settled, "her line drawn before Show: " + JSON.stringify(r));
  assert.deepStrictEqual([r.frames, r.shown.view, r.shown.id], [[r.settled], "client", "c1"], "BB-1: one width all through (it went to 0 and slid back): " + JSON.stringify(r.frames));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 27, BA-1 on his Mac: a slow double click on Copy, its second 420 ms after the first (a double click to macOS, past the eaten window), lands on the note's words and leaves the note (it took it away within a second, the copies made and no word of them)", () => {
  const r = run("r27-mac", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.ba1.hit, r.ba1.up, r.ba1.after], [true, true, true], "BA-1: " + JSON.stringify(r.ba1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 28 (19 Dec 2026; fixed) ----------
test("v387 check round 28 on his Mac, a slow double click (its second 420 ms after the first, a double click to macOS, past the eaten window): BC-1 on Copy, at Show's spot or at a bare part of the button, lands on nothing and leaves the note; BC-2 on the note's words over her page switches no tab", () => {
  const r = run("r28-mac", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.bc1.show.hit, r.bc1.show.after.view, r.bc1.show.after.note, r.bc1.show.after.bob], ["addedGo", "training/t1", true, 2], "BC-1: at Show's spot, Show not shown (it opened Bob's page): " + JSON.stringify(r.bc1.show));
  assert.deepStrictEqual([r.bc1.bare.after.view, r.bc1.bare.after.note], ["training/t1", true], "BC-1: at a bare part of the button, the note stays (it went at once, the copies made and no word of them): " + JSON.stringify(r.bc1.bare));
  assert.deepStrictEqual([r.bc2.after.view, r.bc2.after.tab], ["client/c1", "workouts"], "BC-2: once the note went, nothing under its words switched or opened (her Profile opened; v389: her page under it, the tab bar below): " + JSON.stringify(r.bc2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 29 (20 Dec 2026; each fixed) ----------
for (const [what, scene, opt] of [["his Mac", "r29-mac", ["light", "1280x800", "wheel"]], ["a phone", "r29", []]]) test("v387 check round 29 (" + what + "): BE-1 a slow double click on Copy at the round +'s spot moves no focus to it, so a Space makes no workout; BE-2 a click or tap at Show's spot just after the note that came up under it went lands on nothing", () => {
  const r = run(scene, ...opt);
  assert.ok(!r.error, r.error);
  if (r.be1) {
    assert.ok(r.be1.inDone, "the round + lies under Copy: " + JSON.stringify(r.be1));
    assert.deepStrictEqual([r.be1.after.focus !== "addBtn", r.be1.space.jane, r.be1.space.view], [true, r.be1.before.jane, "client/c1"], "BE-1: no focus on the round +, and a Space made no workout (it made and opened one): " + JSON.stringify(r.be1));
  }
  assert.deepStrictEqual([r.be2.note, r.be2.view, r.be2.tab], [false, "client/c1", "workouts"], "BE-2: the note gone on time, and the click aimed at it switched nothing (it opened her tab): " + JSON.stringify(r.be2));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 29, BF-1 on his Mac: the several days opened and ticked with the mouse, a Return changes no tick (Chrome took the last day clicked off, Safari ticked today); opened from the keyboard they still start on today (round 15's AD-1)", () => {
  const r = run("r30-mac", "light", "1280x800", "wheel");
  assert.ok(!r.error, r.error);
  assert.ok(!/^day /.test(r.bf1.opened) && !/^day /.test(r.bf1.clicked), "no day holds the keyboard's place: " + JSON.stringify(r.bf1));
  assert.deepStrictEqual([r.bf1.ticked.length, r.bf1.after.ticks, r.bf1.after.up, r.bf1.ring], [2, r.bf1.ticked, true, "none"], "BF-1: the ticks as they were, the days still up, no ring round the sheet: " + JSON.stringify(r.bf1));
  assert.deepStrictEqual([/^day /.test(r.bg1.opened), r.bg1.ticked.length, r.bg1.after], [true, 2, r.bg1.ticked], "BG-1 (round 30): opened from the keyboard, on today, ticked with the mouse: a Return ticks nothing more (it ticked today too): " + JSON.stringify(r.bg1));
  assert.deepStrictEqual(r.bi1, { place: true, ticked: true }, "BI-1 (round 31): VoiceOver's press ticks the day and keeps its place there (it went to the sheet's top after every tick)");
  assert.deepStrictEqual([r.bi2.ticked.length, r.bi2.after.month, r.bi2.after.ticks], [2, r.bi2.month, r.bi2.ticked], "BI-2 (round 31): after the month arrow and two days clicked, a Return turns no month and changes no tick (it turned the month): " + JSON.stringify(r.bi2));
  assert.ok(/#addedNote \.an-text, #addedGo \{ -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; \}/.test(fs.readFileSync(path.join(here, "..", "index.html"), "utf8")), "BG-2 (round 30): a finger held on the note selects no word (iOS's selection cancelled the press that held it)");
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 32 (20 Dec 2026; fixed) ----------
test("v387 check round 32, BL-1: after a copy to her own self and Show, going to the page Show's way back points to spends it: her workout copied, opened again from her list, then Back lands on her page whose Back says Clients; History opened again, then Back, the same (Back went round between the two)", () => {
  const r = run("r32");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.loop.shown.view, r.loop.shown.back, r.loop.again.view, r.loop.back1.view, r.loop.back1.back, r.loop.back2.view], ["client", "Upper body", "training", "client", "Clients", "clients"], "BL-1, her workout: " + JSON.stringify(r.loop));
  assert.deepStrictEqual([r.hist.shown.back, r.hist.back1.view, r.hist.back1.back], ["History", "client", "Clients"], "BL-1, History: " + JSON.stringify(r.hist));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 33 (20 Dec 2026; fixed) ----------
test("v387 check round 33, BN-1: Copy N workouts leaves a form video playing on the workout page he stays on (every card was drawn anew, and it closed)", () => {
  const r = run("r33");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.bn1.play, r.bn1.before, r.bn1.after.iframes, r.bn1.after.note, r.bn1.after.bob, r.bn1.after.view], [true, 1, 1, true, 2, "training"], "BN-1: " + JSON.stringify(r.bn1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 34 (20 Dec 2026; fixed) ----------
test("v387 check round 34, BO-1: copies to her own self from her workout drop the picture of her page taken as he left it, so the swipe back never shows her page without them", () => {
  const r = run("r34");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.bo1.before, r.bo1.after, r.bo1.view.view], [true, false, "training"], "BO-1: " + JSON.stringify(r.bo1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 35 (20 Dec 2026; fixed) ----------
test("v387 check round 35: the copies drop only the swipe back's pictures they make old: the Clients page's when one lands today (BQ-1: it said \"No workouts today\"), never for copies to days to come; her History's only when one lands on a past day or today (BQ-3: it went blank for copies next week)", () => {
  const r = run("r35");
  assert.ok(!r.error, r.error);
  assert.ok(r.bq.clients0 >= 1, "the Clients page pictured as he left it: " + JSON.stringify(r.bq));
  if (r.bq.later) assert.strictEqual(r.bq.clientsAfterBob, r.bq.clients0, "copies to Bob on days to come keep the Clients page's picture: " + JSON.stringify(r.bq));
  assert.strictEqual(r.bq.clientsAfterToday, 0, "BQ-1: a copy landing today drops it: " + JSON.stringify(r.bq));
  if (r.bq.later) assert.deepStrictEqual([r.bq.hist0 >= 1, r.bq.histAfter, r.bq.mainAfter], [true, r.bq.hist0, 0], "BQ-3: her History kept for copies next week, her page dropped: " + JSON.stringify(r.bq));
  assert.strictEqual(r.bq.histAfterToday, r.bq.hist0, "BS-2 (round 36): her History kept for a copy landing today too, a copy never changing History (it slid in blank): " + JSON.stringify(r.bq));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 35, BR-1: late in December, two days of next January ticked on a 320 phone at a large Text Size: the line under the month names them, the year dropped within half a year (it said \"2 workouts\", as the button)", () => {
  const r = run("r36", "20", "320x568", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.br1.month, r.br1.ticks], ["2026-12", ["2027-01-04", "2027-01-11"]], JSON.stringify(r.br1));
  assert.deepStrictEqual([r.br1.line.seen, r.br1.line.read], ["", ""], "BR-1 (v389, the owner's pick B): no line under the month any more; the button says the count: " + JSON.stringify(r.br1.line));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 36 (20 Dec 2026; fixed) ----------
test("v387 check round 36: BS-4 four days on a 320 phone at the largest Text Size: the line gives the first and last day, not the count the button already says; BS-1 a day of this year more than half a year on keeps its year in the line (it read as last year's)", () => {
  const a = run("r37", "24", "320x568", "today=2026-12-20");
  assert.ok(!a.error, a.error);
  assert.deepStrictEqual([a.ticks.length, a.done], [4, "Copy 4 Workouts"], JSON.stringify(a));
  assert.strictEqual(a.line.seen, "", "BS-4 (v389, the owner's pick B): no line under the month: " + JSON.stringify(a.line));
  const b = run("r38", "16", "402x874", "today=2026-01-02");
  assert.ok(!b.error, b.error);
  assert.deepStrictEqual([b.line.month, b.ticks], ["2026-07", ["2026-07-20"]], JSON.stringify(b));
  assert.deepStrictEqual([b.line.seen, b.line.read], ["", ""], "BS-1 (v389, the owner's pick B): no line; the day itself keeps its year for VoiceOver (below): " + JSON.stringify(b.line));
  assert.ok(/2026/.test(b.label || ""), "BU-1 (round 37): the day's own VoiceOver words keep its year too (\"Monday, July 20\"): " + JSON.stringify(b.label));
  assert.deepStrictEqual([a.errors, b.errors], [[], []]);
});

// ---------- his answer of 20 Dec 2026 (AB-3, "I don't need past days") ----------
test("v387, his answer of 20 Dec 2026 (\"I don't need past days\"): the several days start today, the days gone by greyed and taking no tick, for Copy workout and a template's Use for client; an empty workout's one day keeps them, as before", () => {
  const r = run("r39", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.copy.yesterday, r.copy.today, r.copy.ticks], [{ off: true, disabled: true }, { off: false, disabled: false }, ["2026-12-20"]], "Copy: yesterday greyed and no tick, today ticked: " + JSON.stringify(r.copy));
  assert.deepStrictEqual([r.tpl.multi, r.tpl.yesterday], [true, { off: true, disabled: true }], "a template's Use: yesterday greyed: " + JSON.stringify(r.tpl));
  assert.deepStrictEqual([r.bare.multi, r.bare.yesterday], [false, { off: false, disabled: false }], "an empty workout's one day: as before: " + JSON.stringify(r.bare));
  assert.deepStrictEqual([r.page.multi, r.page.yesterday], [true, { off: true, disabled: true }], "round 39, BX-4: the template page's own Use for client too: " + JSON.stringify(r.page));
  assert.deepStrictEqual([r.show.view, r.show.weekOff], ["client/c2", 2], "round 39, BX-2: Show lands on the first copy's week, two weeks on: " + JSON.stringify(r.show));
  assert.deepStrictEqual([r.mid.before.ticks, r.mid.before.done, r.mid.todayNow, r.mid.tickedGone, r.mid.after.done, r.mid.bob.includes("2026-12-20"), r.mid.bob.includes("2026-12-22")], [["2026-12-20", "2026-12-22"], "Copy 2 Workouts", "2026-12-21", { tick: false, off: true }, "Copy Workout", false, true], "round 39, BX-1: past midnight, the day gone by greyed with no tick, out of the count and the copies (a copy was made on yesterday): " + JSON.stringify(r.mid));
  assert.deepStrictEqual(r.keys, { month: "2026-12", place: "dpPrev" }, "round 39, BX-5 (round 40, BY-4): the keyboard's place stays on the arrow pressed, dimmed at the first month (it fell to the page): " + JSON.stringify(r.keys));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 40 (20 Dec 2026; fixed) ----------
test("v387 check round 40: BY-1 Done pressed past midnight before the minute's redraw draws the days anew first, then makes what is left; BY-2 a day gone by holds nothing against a tap on the dim and feeds no Repeat; BY-4 from the keyboard the last month's arrow keeps the place, dimmed, and a held Enter turns nothing back", () => {
  const r = run("r40", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.by1.today, r.by1.first.up, r.by1.first.bob, r.by1.first.foot.ticks, r.by1.first.foot.done], ["2026-12-21", true, r.by1.bob0, ["2026-12-22"], "Copy Workout"], "BY-1: the first Done drew the days anew, nothing made (it made the rest at once): " + JSON.stringify(r.by1));
  assert.ok(r.by1.second.bob.includes("2026-12-22") && !r.by1.second.bob.includes("2026-12-20"), "the second Done makes Dec 22 alone: " + JSON.stringify(r.by1.second));
  assert.deepStrictEqual([r.by2.holds.ticks, r.by2.closedByDim, r.by2.afterRepeat.reps, r.by2.afterRepeat.done], [0, true, [], null], "BY-2: nothing in sight holds the days, and Repeat adds no week from a day gone by: " + JSON.stringify(r.by2));
  assert.deepStrictEqual([r.by4.month, r.by4.place, r.by4.dimmed], [r.by4.last, "dpNext", "true"], "BY-4: " + JSON.stringify(r.by4));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 41 (20 Dec 2026; fixed) ----------
test("v387 check round 41: BZ-2 a change of Repeat's weeks past midnight counts only the days in sight (round 42's one rule: the day gone by goes with its weeks at the next drawing); BZ-3 a tap on another day past midnight before the minute's redraw draws the days anew first; BZ-1 the dimmed last-month arrow keeps its keyboard ring at full strength", () => {
  const r = run("r41", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.bz2.before, r.bz2.past, r.bz2.after, r.bz2.sundays], ["Copy 12 Workouts", "Copy 8 Workouts", "Copy 12 Workouts", []], "BZ-2 (round 42, CA-1: one rule): the day gone by goes at the next drawing with its weeks, what is in sight is what Done makes, a change of weeks counting no day out of sight: " + JSON.stringify(r.bz2));
  assert.deepStrictEqual([r.bz3.gone, r.bz3.foot.ticks, r.bz3.foot.done], [{ off: true, tick: false }, ["2026-12-22"], "Copy Workout"], "BZ-3: the days drawn anew, the tap on Dec 23 spent on that (it went on unseen): " + JSON.stringify(r.bz3));
  assert.deepStrictEqual([r.bz1.dimmed, r.bz1.focused, r.bz1.opacity, r.bz1.ring !== "none"], ["true", true, "1", true], "BZ-1: the arrow's glyph dimmed, not its ring: " + JSON.stringify(r.bz1));
  assert.notStrictEqual(r.bz1.color, r.bz1.otherColor, "the dimmed arrow looks dimmed: " + JSON.stringify(r.bz1));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 42 (20 Dec 2026; fixed: one rule for midnight) ----------
test("v387 check round 42, CA-1: past midnight before the minute's redraw, a Repeat picked or a window resized draws the days anew first (the day gone by greyed, its tick and weeks gone), so what is in sight is what Done makes; CA-2 a dimmed arrow takes no hover fade", () => {
  const r = run("r42", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.rep.gone, r.rep.foot.ticks, r.rep.foot.reps, r.rep.foot.done], [{ off: true, tick: false }, ["2026-12-22"], ["2026-12-29", "2027-01-05", "2027-01-12"], "Copy 4 Workouts"], "a Repeat picked: " + JSON.stringify(r.rep));
  assert.deepStrictEqual([r.resize.gone, r.resize.foot.ticks, r.resize.foot.done], [{ off: true, tick: false }, ["2026-12-22"], "Copy Workout"], "a window resized: " + JSON.stringify(r.resize));
  assert.ok(/\.mnav\[aria-disabled="true"\], \.mnav\[aria-disabled="true"\]:hover \{ opacity: 1;/.test(fs.readFileSync(path.join(here, "..", "index.html"), "utf8")), "CA-2: no hover fade on a dimmed arrow");
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 43 (20 Dec 2026; fixed) ----------
test("v387 check round 43: CB-1 past midnight a tap or Done with no tick gone goes on at once (every picker's first press was spent on the redraw); CB-2 a quick double press on Done that redraws first makes nothing (the copies came unseen); CB-3 (since his redesign of 20 Dec 2026) End After's + past midnight draws the days anew first, then steps; CB-4 a dimmed arrow is GrayText in contrast themes under the mouse too", () => {
  const r = run("r43", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.cb1.tap, ["2026-12-22", "2026-12-23", "2026-12-24"], "CB-1, a tap: " + JSON.stringify(r.cb1));
  assert.deepStrictEqual([r.cb1.done.up, r.cb1.done.bob], [false, ["2026-12-22", "2026-12-23"]], "CB-1, Done: " + JSON.stringify(r.cb1));
  assert.deepStrictEqual([r.cb2.up, r.cb2.bob, r.cb2.ticks], [true, [], ["2026-12-22"]], "CB-2: " + JSON.stringify(r.cb2));
  assert.deepStrictEqual([r.cb3.before, r.cb3.after.done, r.cb3.after.times, r.cb3.after.ticks, r.cb3.after.reps, r.cb3.gone], ["Copy 6 Workouts", "Copy 4 Workouts", "4 times", ["2026-12-22"], ["2026-12-29", "2027-01-05", "2027-01-12"], { off: true, tick: false }], "End After's + past midnight before the minute's redraw (his redesign of 20 Dec 2026): the days drawn anew first, Sunday gone with its repeats, then the step: " + JSON.stringify(r.cb3));
  assert.ok(/@media \(forced-colors: active\) \{ \.mnav\[aria-disabled="true"\], \.mnav\[aria-disabled="true"\]:hover \{ color: GrayText; \} \}/.test(fs.readFileSync(path.join(here, "..", "index.html"), "utf8")), "CB-4");
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 44 (20 Dec 2026; fixed) ----------
test("v387 check round 44: CC-1 two quick Enters on Done past midnight, a tick gone: the first draws the days anew and the second waits, as a mouse's or a finger's does since round 43 (the copies came unseen); an Enter after the wait makes them; CC-2 a double click on another day the same: the first draws the days anew, the second ticks nothing", () => {
  const r = run("r43", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.cc1.up, r.cc1.bob, r.cc1.ticks], [true, [], ["2026-12-22"]], "CC-1, two Enters 150 ms apart: " + JSON.stringify(r.cc1));
  assert.deepStrictEqual([r.cc1.later.up, r.cc1.later.bob], [false, ["2026-12-22"]], "CC-1, an Enter once the wait is over: " + JSON.stringify(r.cc1));
  assert.deepStrictEqual([r.cc2.up, r.cc2.title, r.cc2.gone, r.cc2.ticks], [true, "Copy to Bob Stone", { off: true, tick: false }, []], "CC-2, a double click (the days open, not an old drawing): " + JSON.stringify(r.cc2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 45 (20 Dec 2026; CD-2 fixed; CD-1 is the owner's call) ----------
test("v387 check round 45, CD-2: Return held on Done past midnight, a tick gone: the first press draws the days anew and the key's own repeats make no copies (they made them before the key was let go)", () => {
  const r = run("r43", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.cd2.up, r.cd2.bob, r.cd2.ticks], [true, [], ["2026-12-22", "2026-12-23"]], "CD-2: " + JSON.stringify(r.cd2));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- his redesign of 20 Dec 2026: Repeat as Apple's Calendar's ----------
test("v387 (his redesign of 20 Dec 2026): Every Day, Every 2 Weeks and Every Month repeat each date selected; End After's - and + by a finger, 2 at least (- dimmed there); a monthly date with no such day in a month has none there, as Apple's; Repeat back to Never hides End After", () => {
  const r = run("nd", "light", "402x874");
  assert.ok(!r.error, r.error);
  const d3 = add(r.last.slice(0, 8) + "03", 0);
  assert.deepStrictEqual([r.day.rep, r.day.days, r.day.end.shown, r.day.end.v], ["Every Day", [0, 1, 2, 3].map((n) => add(d3, n)), true, "4 times"], "Every Day, 4 times: four days running");
  assert.deepStrictEqual([r.day.end.labels, r.day.end.group], [["Fewer times", "More times"], "dpEndLabel"], "VoiceOver hears End After and what each end does");
  assert.deepStrictEqual([r.plus2.days.length, r.plus2.end.v], [6, "6 times"], "+ twice: 6");
  assert.deepStrictEqual([r.min.days, r.min.end.v, r.min.end.minus, r.min.end.plus], [[d3, add(d3, 1)], "2 times", "true", null], "- down to 2 and no further, - dimmed there");
  assert.deepStrictEqual(r.two.days, [d3, add(d3, 14)], "Every 2 Weeks, 2 times");
  assert.deepStrictEqual([r.none.days, r.none.done, r.none.hint], [[], null, "Select Days to Copy To"], "the one date taken off: nothing to make, the words in the button's place");
  const [y, m] = r.last.split("-").map(Number), want = [];
  for (let k = 0; want.length < 3 && k < 24; k++) { const x = new Date(y, m - 1 + k, r.lastN, 12); if (x.getDate() === r.lastN) want.push(x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(r.lastN).padStart(2, "0")); }
  assert.deepStrictEqual([r.month.days, r.month.end.v], [want, "3 times"], "Every Month from the month's last day (" + r.last + "), 3 times: a month with no such day has none, as Apple's Calendar");
  assert.deepStrictEqual([r.never.rep, r.never.end.shown, r.never.days], ["Never", false, [r.last]], "Repeat back to Never: End After goes, the date alone");
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 46 (20 Dec 2026, the redesign's first; fixed) ----------
for (const [why, root, size] of [["his phone's size", "", "402x874"], ["a 6.1-inch iPhone, Text Size XXXL", "21.65", "393x852"]]) test("v387 check round 46 (" + why + "): CE-1 End After's number keeps its box from 9 to 10 to 52, so a step never wraps the row nor moves the month; CE-2 its live words are written only when they change; CE-4 the number shown is the number each date makes, a tap on another date changing nothing in it; CE-5 its ends are the stepper's own size, a dimmed one with no hover fade", () => {
  const r = run("r46", root || "light", size);
  assert.ok(!r.error, r.error);
  const [a, b, c] = r.ce1;
  assert.deepStrictEqual([a.v, b.v, c.v], ["9 times", "10 times", "52 times"], JSON.stringify(r.ce1));
  assert.deepStrictEqual([b.w, c.w, b.rowH, c.rowH, b.grid, c.grid], [a.w, a.w, a.rowH, a.rowH, a.grid, a.grid], "CE-1: the box, the row and the month where they were (9 to 10 widened it 11 points, and at large Text Sizes the row wrapped and the month went up 40): " + JSON.stringify(r.ce1));
  assert.deepStrictEqual([r.ce2, r.ce2tap], [0, 0], "CE-2: a redraw, a resize, or another date on and off write End After's live words no more (each wrote them again, VoiceOver hearing them anew)");
  assert.deepStrictEqual([r.ce4.month, r.ce4.days, r.ce4.after.v, r.ce4.after.days], ["52 times", 52, "52 times", 104], "CE-4: Every Month, 52 times: 52 copies from one date, 104 from two, End After as it was (it showed the earliest date's room in the months drawn, changing as dates were tapped): " + JSON.stringify(r.ce4));
  assert.deepStrictEqual([r.ce5.minH, r.ce5.h], ["0px", 34], "CE-5: the ends 34 tall, the stepper's own (.list button made them 56, the keyboard's ring crossing the line above)");
  assert.ok(/#dpRep \.dp-step-b\[aria-disabled="true"\], #dpRep \.dp-step-b\[aria-disabled="true"\]:hover \{ opacity: 1; \}/.test(fs.readFileSync(path.join(here, "..", "index.html"), "utf8")), "CE-5: a dimmed end takes no hover fade, as the month arrows");
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 47 (20 Dec 2026; fixed) ----------
test("v387 check round 47 by a finger: CF-2 a tap 8 points above or below +'s capsule, inside the row, steps it (34 tall alone, under the app's 44); CF-4 + held steps on as Apple's stepper, its release stepping no more; CF-5 a line for 1,612 days drawn in little time; CF-3 the keyboard's ring outside the stepper", () => {
  const r = run("r47-touch", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.start, r.above, r.below], ["4 times", "5 times", "6 times"], "CF-2: " + JSON.stringify(r));
  assert.ok(parseInt(r.hold.atUp, 10) >= 10 && r.hold.after === r.hold.atUp && r.hold.later === r.hold.after, "CF-4: held 1.6 s it steps on (it stepped once, at the release), and the release steps no more: " + JSON.stringify(r.hold));
  const d = new Date(), inMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();   // every day of this month, 52 times each (1,612 in a month of 31 days)
  assert.ok(r.cf5.days === 52 * inMonth && r.cf5.ms < 50, "CF-5: a redraw with 1,612 days (it worded every one: 150 ms each): " + JSON.stringify(r.cf5));
  assert.ok(!/dp-step-b:focus-visible \{[^}]*outline-offset: -2px/.test(fs.readFileSync(path.join(here, "..", "index.html"), "utf8")), "CF-3: the keyboard's ring outside the stepper, as every control's (inside, on its grey, 1.5:1 in dark)");
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 47 by a mouse (his Mac): CF-1 a click on + takes no focus, so a Return or Space after it steps nothing (each made a copy more on every date); CF-4 + held by the mouse steps on, its release stepping no more", () => {
  const r = run("r47-mouse", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.clicked.v, r.afterEnter, r.afterSpace], ["6 times", "6 times", "6 times"], "CF-1: " + JSON.stringify(r));
  assert.notStrictEqual(r.clicked.focus, "dpEndPlus", "CF-1: the keyboard's place not left on +");
  assert.ok(parseInt(r.hold.atUp, 10) >= 9 && r.hold.after === r.hold.atUp && r.hold.later === r.hold.after, "CF-4: " + JSON.stringify(r.hold));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 48 (20 Dec 2026; fixed) ----------
test("v387 check round 48 by a mouse (his Mac): CG-1 a Control-press held on + steps nothing (its menu kept the release, and it stepped on to 52); CG-3 after a hold let go off +, a Return on it steps (it was swallowed)", () => {
  const r = run("r48-mouse", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.cg1, r.cg1after], ["4 times", "4 times"], "CG-1: " + JSON.stringify(r));
  assert.ok(parseInt(r.cg3.afterHold, 10) >= 5 && parseInt(r.cg3.afterReturn, 10) === parseInt(r.cg3.afterHold, 10) + 1, "CG-3: " + JSON.stringify(r.cg3));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 48 by a finger: CG-2 a pull down begun on + steps nothing, and a hold slid sideways off + stops stepping (held by the end it pressed, it stepped on under the pull until the lift)", () => {
  const r = run("r48-touch", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.pull.during, r.pull.after, r.pull.up], ["4 times", "4 times", true], "CG-2, the pull: " + JSON.stringify(r.pull));
  assert.deepStrictEqual([r.pull.asked, r.pull.tapped], [true, ["4 times", false, true]], "(v404: days picked and pulled over 50 points down: asked at the lift, as Apple's; a tap on + only puts the question away) " + JSON.stringify(r.pull));
  assert.ok(parseInt(r.slide.slid, 10) >= 5 && r.slide.later === r.slide.slid && r.slide.lifted === r.slide.slid, "CG-2, slid off: " + JSON.stringify(r.slide));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 49 (20 Dec 2026; fixed) ----------
test("v387 check round 49 by a finger and a pen: CH-1 a tap on + that drifts 12 points steps, as does a pen's that moves 11 (round 48 swallowed them); CH-3 + held as a sync closes the days: the release lands on nothing behind (it opened the note sheet; since round 50, CI-2, the days close at once and the release is eaten)", () => {
  const r = run("r49-touch", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.start, r.side, r.up, r.pen], ["4 times", "5 times", "6 times", "7 times"], "CH-1: " + JSON.stringify(r));
  assert.deepStrictEqual([r.ch3.during, r.ch3.after.days, r.ch3.after.sheets, r.ch3.after.view], [false, false, [], "training/t1"], "CH-3: " + JSON.stringify(r.ch3));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 49 by a mouse (his Mac): CH-2 a hold slid off + and back after half a second, and a hold across a window's blur, step no more at the release (each stepped once more)", () => {
  const r = run("r49-mouse", "light", "1280x800", "today=2026-12-20");
  assert.ok(!r.error, r.error);
  assert.ok(parseInt(r.offHeld, 10) >= 5 && r.backHeld === r.offHeld && r.released === r.offHeld, "CH-2, slid off and back: " + JSON.stringify(r));
  assert.ok(r.blurReleased === r.blurHeld, "CH-2, across a blur: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 50 (20 Dec 2026; fixed) ----------
test("v387 check round 50 by a finger: CI-1 + held across midnight shows each step, and Done right after the lift makes what it says (the number froze while the count went on: \"Copy 6 Workouts\" made 15); CI-2 the days closed under a held + by a sync (Bob shut on his other device; the workout copied deleted, many clients listed): the release lands on nothing (it opened the note sheet, or a client's page)", () => {
  const r = run("r50-touch", "light", "402x874");
  assert.ok(!r.error, r.error);
  const n = parseInt(r.ci1.held, 10);
  assert.ok(n >= 8 && r.ci1.done === "Copy " + n + " Workouts" && r.ci1.shown === "Copy " + r.ci1.made + " Workouts" && r.ci1.made >= n, "CI-1: the number and the button agree while held, and Done makes what the button says as it is tapped (the hold may step once more before the lift): " + JSON.stringify(r.ci1));
  assert.deepStrictEqual([r.ci2.shut.closed, r.ci2.shut.after], [true, { sheets: [], view: "training/t1" }], "CI-2, Bob shut: " + JSON.stringify(r.ci2.shut));
  assert.deepStrictEqual([r.ci2.gone.closed, r.ci2.gone.after], [true, { sheets: [], view: "clients/" }], "CI-2, the workout deleted: " + JSON.stringify(r.ci2.gone));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 50 by a pen: CI-3 a pen pressed on +, slid off and lifted away leaves the days as they were: a sync's new workout draws its chip, and Bob deleted closes them (round 49's wait never ended: no chip, the days stayed up)", () => {
  const r = run("r50-pen", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.ok(/Legs$/.test(r.ci3.chip || "") && r.ci3.closed === true, "CI-3: the chip drawn and the days closed: " + JSON.stringify(r.ci3));
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 51 (20 Dec 2026; fixed) ----------
test("v387 check round 51 by a finger: CJ-1 a quick tap on + as a sync shuts Bob, its redraw held for the press and drawn at the release before the tap's click: the click lands on nothing behind (it opened the note sheet)", () => {
  const r = run("r51-gap", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.cj1.upDuring, r.cj1.after.up, r.cj1.after.sheets, r.cj1.after.view, r.cj1.after.shield], [true, false, [], "training/t1", false], "CJ-1: " + JSON.stringify(r.cj1));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 51 by a finger: CJ-2 + held over an exercise's name box as a sync closes the days: the cover over the page takes the tap, so no box takes the focus and no keyboard comes (only the click was eaten: the tap's mousedown focused the box behind)", () => {
  const r = run("r51-name", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.cj2.under, r.cj2.same], ["TEXTAREA", true], "the setup: a name box under +: " + JSON.stringify(r.cj2));
  assert.deepStrictEqual([r.cj2.shieldDuring, r.cj2.after.up, r.cj2.after.sheets, r.cj2.after.typing, r.cj2.after.shield], [true, false, [], false, false], "CJ-2: " + JSON.stringify(r.cj2));
  assert.notStrictEqual(r.cj2.after.active, "TEXTAREA", "CJ-2: the box behind took no focus");
  assert.deepStrictEqual(r.errors, []);
});

// ---------- check round 52 (20 Dec 2026; fixed) ----------
test("v387 check rounds 52 and 53 by a finger: CK-1 a quick tap on Repeat as a sync shuts Bob, its redraw drawn at the finger's release before its click (v386's wait): the days closed under the tap, its click lands on nothing (Jane's Complete set under it logged a set)", () => {
  const r = run("r52-rep", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.ok(/^(LABEL|BUTTON)\./.test(r.under) && r.before.sets === 0, "the setup: a control of Jane's under Repeat's button (Complete set; v389's regular month lifts Repeat over Add Note), no set logged: " + JSON.stringify(r));
  assert.deepStrictEqual([r.upDuring, r.after.up, r.after.view, r.after.sheets, r.after.sets], [true, false, "training/t1", [], 0], "CK-1: " + JSON.stringify(r.after));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 52 by a finger: CK-2 + held over 5 s after a sync closed the days under it: its release still lands on nothing (it opened the note sheet; since round 53, CL-3, the cover stays while the finger does, 30 s at most); CK-3 the days copied from the preview closed over it: the cover is never inert, so the tap's focus stays out of the preview", () => {
  const r = run("r52-long", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.coverAt5, r.after.sheets, r.after.view, r.after.sets, r.after.shield], [true, [], "training/t1", 0, false], "CK-2: the cover still up at 5.4 s with the finger down, gone after its release, which landed on nothing: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
  const q = run("r52-pv", "light", "402x874");
  assert.ok(!q.error, q.error);
  assert.deepStrictEqual([q.during, q.after.sheets, q.after.view], [{ cover: true, inert: false, pv: true }, ["pvSheet"], "client/c1"], "CK-3: " + JSON.stringify(q));
  assert.notStrictEqual(q.after.active, "pvScroll", "CK-3: the tap's focus did not reach the preview's scroll");
  assert.deepStrictEqual(q.errors, []);
});

// ---------- check round 53 (20 Dec 2026; fixed) ----------
test("v387 check round 53: CL-1 a finger's tap on a card's \"…\" as a sync changes the workout: the menu the tap opens stays open (round 52 held every redraw till a finger's click, and it closed the menu at once: v386's wait is back as it was, the days' own taps followed instead); CL-2 a pen's tap on Repeat as a sync shuts Bob lands on nothing (Complete set behind it logged a set); CL-3 + held over 5 s past a close over a name box: the box takes no focus at the lift (the tap's mousedown was eaten with its click)", () => {
  const r = run("r53-menu", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.ok(r.found, "a card's \"…\"");
  assert.deepStrictEqual([r.after.menu, r.after.logged], [true, 1], "CL-1, a tap in an iPhone's order: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
  const pen = run("r53-penrep", "light", "402x874");
  assert.ok(!pen.error, pen.error);
  assert.deepStrictEqual([pen.before, pen.after.up, pen.after.sheets, pen.after.view, pen.after.sets, pen.after.cover], [0, false, [], "training/t1", 0, false], "CL-2, a pen's tap on Repeat as Bob is shut: " + JSON.stringify(pen));
  assert.deepStrictEqual(pen.errors, []);
  const q = run("r53-name-long", "light", "402x874");
  assert.ok(!q.error, q.error);
  assert.deepStrictEqual([q.cj2.under, q.cj2.after.sheets, q.cj2.after.typing], ["TEXTAREA", [], false], "CL-3: " + JSON.stringify(q.cj2));
  assert.notStrictEqual(q.cj2.after.active, "TEXTAREA", "CL-3: the box behind took no focus");
  assert.deepStrictEqual(q.errors, []);
});

// ---------- check round 54 (20 Dec 2026; fixed) ----------
test("v387 check round 54: CM-1 a finger's tap on Repeat that drifts 12 points (still a tap: it clicks), in an iPhone's order, as a sync shuts Bob: the days closed under it, so it lands on the cover and nothing behind (round 53 stopped following a press moved past 10 points, and Complete set behind logged a set); the pull's own close raises no cover, and the next tap goes through", () => {
  const r = run("r54-drift", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.before, r.clicked, r.after.up, r.after.sheets, r.after.sets, r.after.cover], [0, "dpShield", false, [], 0, false], "CM-1: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
  const q = run("r54-pull", "light", "402x874");
  assert.ok(!q.error, q.error);
  assert.deepStrictEqual([q.pulled.cover, q.pulled.later, q.next], [false, { up: false, cover: false }, true], "the pull: " + JSON.stringify(q));
  assert.deepStrictEqual(q.errors, []);
});

// ---------- check round 55 (20 Dec 2026; fixed) ----------
test("v387 check round 55: CN-1 a tap on a row of Repeat's menu as a sync shuts Bob (in an iPhone's order, and held a second by a real finger): the menu goes with the days and the tap lands on nothing (it was not followed, and Complete set behind logged a set); CN-2 a tap begun during the pull's slide and let go just after the days close lands on nothing (round 54 let it go at the pull's close)", () => {
  const r = run("r55-menu", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.before, r.clicked, r.quick.up, r.quick.menu, r.quick.sheets, r.quick.sets, r.quick.cover], [0, "dpShield", false, false, [], 0, false], "CN-1, a quick tap: " + JSON.stringify(r.quick));
  assert.deepStrictEqual([r.heldDuring.up, r.heldDuring.cover, r.held.sheets, r.held.sets, r.held.cover], [false, true, [], 0, false], "CN-1, held: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
  const q = run("r55-pulltap", "light", "402x874");
  assert.ok(!q.error, q.error);
  assert.ok(q.found, "a Complete set under the days");
  assert.deepStrictEqual([q.before, q.after.up, q.after.sheets, q.after.sets, q.after.cover], [0, false, [], 0, false], "CN-2: " + JSON.stringify(q));
  assert.deepStrictEqual(q.errors, []);
});

// ---------- check round 56 (20 Dec 2026; fixed) ----------
test("v387 check round 56: CO-1 with Reduce Motion a short sharp flick (never 24 points from its press) closes a one-day picker at its lift with no cover, so a deliberate tap 150 ms on goes through (the cover stood 350 ms and ate it); CO-2 a menu over the days that is not Repeat's (a message's link menu): its row tapped as a sync shuts Bob is picked (round 55 followed it, the cover ate the tap and the menu stayed up)", () => {
  const r = run("r56-flick", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.before, r.flick, r.after], [0, { up: false, cover: false }, { up: false, cover: false, sets: 1 }], "CO-1: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
  const q = run("r56-othermenu", "light", "402x874");
  assert.ok(!q.error, q.error);
  assert.deepStrictEqual([q.after.picked, q.after.menu, q.after.days, q.after.cover], [true, false, false, false], "CO-2: " + JSON.stringify(q));
  assert.deepStrictEqual(q.errors, []);
});

// ---------- check round 57 (20 Dec 2026; fixed) ----------
test("v387 check round 57: CP-1 a tap begun during the pull's slide, let go just before its end, its click 10 ms on after the close: it lands on the cover (round 56 let it go with the pull's own press, and Complete set behind logged a set); CP-2 with Repeat's menu up, a press on a day held while a sync redraws the days: the day stays under it, its release is heard, and a later close with no finger down raises no cover (the day was drawn away, an iPhone sent the release there unheard, and the cover stood 30 s over every tap)", () => {
  const r = run("r57-pulltap", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.ok(r.found, "a Complete set under the days");
  assert.deepStrictEqual([r.before.sets, r.after.days, r.after.sets, r.after.cover, r.bClick], [0, false, 0, false, "dpShield"], "CP-1: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
  const q = run("r57-menutouch", "light", "402x874");
  assert.ok(!q.error, q.error);
  assert.deepStrictEqual([q.menuUp, q.press.connected, q.closed.days, q.closed.cover, q.tMoreMenu], [true, true, false, false, true], "CP-2: " + JSON.stringify(q));
  assert.deepStrictEqual(q.errors, []);
});

// ---------- check round 58 (20 Dec 2026; fixed) ----------
test("v387 check round 58 on his Mac: CQ-1 a mouse press that closes Repeat's menu, dragged off the days and let go under the month (v389: on Repeat's label): the days still redraw (a sync's new workout drawn), the months never follow the mouse after, and the next clicks tick their days (its release was heard only on the days: every redraw waited for good, the months followed the mouse and a click only caught them)", () => {
  const r = run("r58-mac", "light", "1280x800", "today=2026-12-03");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.menuUp, r.redraw, r.after, r.ticks], [true, { oldConnected: false, legs: true }, r.before, ["2026-12-15", "2026-12-17"]], "CQ-1: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
});

test("v387 check round 58 by a finger: CQ-2 + held 21 s as a sync closes the days: its release lands on nothing (round 57 took a press held over 20 s for one whose release was lost, and Add note opened behind); a press whose release goes unheard: the cover a later close raises ends at the first new press on it, the next tap working (it stood 30 s)", () => {
  const r = run("r58-hold21", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.after.days, r.after.sheets, r.after.cover], [false, [], false], "CQ-2: " + JSON.stringify(r));
  assert.deepStrictEqual(r.errors, []);
  const q = run("r58-lost", "light", "402x874");
  assert.ok(!q.error, q.error);
  assert.deepStrictEqual([q.coverUp, q.first.cover, q.second.menu, q.second.cover], [true, false, true, false], "the cover's end: " + JSON.stringify(q));
  assert.deepStrictEqual(q.errors, []);
});

// ---------- check round 59 (20 Dec 2026; fixed) ----------
test("v387 check round 59: CR-1 a second finger or a palm on the cover while the first still holds + (in an iPhone's order): the cover stays and the first one's lift lands on nothing (it ended the cover, and Add note opened behind); CR-2 the app put away with a finger on the days: that press ends, and the days redraw after (they waited for good); CR-3 Repeat's menu up, + held: the press only closes the menu, End After unchanged (it stepped under the open menu)", () => {
  const a = run("r59-palm", "light", "402x874");
  assert.ok(!a.error, a.error);
  assert.deepStrictEqual([a.res.coverUp, a.res.coverAfterB, a.res.clickOn, a.res.sheets, a.res.cover], [true, true, "dpShield", [], false], "CR-1: " + JSON.stringify(a.res));
  assert.deepStrictEqual(a.errors, []);
  const b = run("r59-hide", "light", "402x874");
  assert.ok(!b.error, b.error);
  assert.deepStrictEqual(b.res, { chip: true }, "CR-2: " + JSON.stringify(b.res));
  assert.deepStrictEqual(b.errors, []);
  const c = run("r59-menu", "light", "402x874");
  assert.ok(!c.error, c.error);
  assert.deepStrictEqual([c.menuUp, c.during, c.after], [true, { menu: false, v: "4 times" }, { menu: false, v: "4 times", every: "Every Week" }], "CR-3: " + JSON.stringify(c));
  assert.deepStrictEqual(c.errors, []);
});
