// v389 (the owner's asks and picks of 21 Dec 2026, after the owner's iPhone screenshots of v387's copy sheet: "why doesn't the calendar looks smushed?
// I want it regular size and regular size circles"; "copy to <client> can be aesthetically little better .. this doesn't seem like Apple" and the owner's
// pick B, Copy-look-options.jpg: Apple's sheet top, X left and the title in the middle, the big button kept, no line; "I want consistency across
// the app ... yes the x everywhere and make sure slide down closes the window as well"; "Yes ask if Apple asks", Close-after-picking.jpg; the five
// other sheets, Five-sheets-with-X.jpg). Measured on the iOS 27.2 simulator: Health's Select Period Days and Calendar's Custom (the X 16 in from
// the sheet's top and left, the title in the middle), Calendar's New Event (a sheet with something entered asks "Discard Changes" from its X, its
// slide down too; with nothing entered both close at once). The real page in headless Chrome (copy-days-v387-probe.mjs, scenes v389-*), real
// touches and keys, made-up people. Each fails on v388. Since the owner's ask of 28 Dec 2026 (every card as high as Apple's) a phone's card stands
// right under the clock and stays there, no dim above it: what needs a dim to tap or a sheet that moves is played on an iPad's window (820 x 1180)
// as well, where the sheets are as they were.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "copy-days-v387-probe.mjs"), ...args], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const X = (h) => h && h.x && [h.x.l, Math.abs(h.x.t - 16) <= 1, h.x.w, h.x.pvx, h.x.label, h.x.inHead];
const XWANT = [16, true, 44, true, "Cancel", true];

test("v389: the date sheets wear Apple's top (the X 16 in from the sheet's top and left, the title in the middle, 17 points), the several days' month at the regular size on the owner's iPhone home-screen app (402 x 812, a finger: v387's smaller month, 30-point circles, had caught it), and no line under it", () => {
  const r = run("v389-top", "light", "402x812");
  assert.ok(!r.error, r.error);
  for (const [k, h] of [["the copy sheet", r.copy], ["a one-day sheet (Reschedule)", r.one]]) {
    assert.deepStrictEqual(X(h), XWANT, k + ": the X at the top left, called Cancel (v388: the word Cancel at the right): " + JSON.stringify(h));
    assert.deepStrictEqual([h.title.align, Math.abs(h.title.mid) <= 2, h.title.size, h.cancels], ["center", true, "17px", 0], k + ": the title in the middle (v388: on the left): " + JSON.stringify(h));
    assert.strictEqual(h.circle, 38, k + ": the regular month's 38-point circles, as on her page: " + JSON.stringify(h));
  }
  assert.ok(r.copy.coarse, "(the setup) a finger's page, as the owner's iPhone");
  assert.deepStrictEqual(r.copy.line, { hidden: true, text: "" }, "no line under the several days' month (the owner's pick B): " + JSON.stringify(r.copy.line));
  assert.deepStrictEqual(r.errors, []);
});

test("v389: the copy sheet with a date picked asks Apple's question before it closes: Escape asks (v388 closed it, the date lost), Escape again closes the question only, the X asks, Discard Changes closes; with nothing picked the X closes at once", () => {
  const r = run("v389-esc", "light", "402x874"), Q = { words: "Discard the dates you picked?", onTop: true };
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.first, { up: true, picks: 1, asked: Q }, "Escape asks: " + JSON.stringify(r.first));
  assert.deepStrictEqual(r.second, { up: true, picks: 1, asked: null }, "Escape again: the question goes, the date kept: " + JSON.stringify(r.second));
  assert.deepStrictEqual(r.x, { up: true, picks: 1, asked: Q }, "the X asks: " + JSON.stringify(r.x));
  assert.deepStrictEqual(r.after.up, false, "Discard Changes closes: " + JSON.stringify(r.after));
  assert.deepStrictEqual([r.none.up, r.none.asked], [false, null], "nothing picked: the X closes at once: " + JSON.stringify(r.none));
  assert.deepStrictEqual(r.errors, []);
});

for (const [what, scene, words] of [["Time Away", "v389-aw", "Discard your changes?"], ["New Client", "v389-nc", "Discard this new client?"]]) test("v389: " + what + "'s X closes at once with nothing changed and asks with a change (v388 closed it, the change lost); Discard Changes closes", () => {
  const r = run(scene, "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.none, { up: false, asked: null }, "nothing changed: the X closes at once: " + JSON.stringify(r.none));
  assert.strictEqual(r.holds, true, "(the setup) something changed");
  assert.deepStrictEqual(r.x, { up: true, asked: { words, onTop: true } }, "a change: the X asks, over the sheet: " + JSON.stringify(r.x));
  assert.strictEqual(r.after.up, false, "Discard Changes closes: " + JSON.stringify(r.after));
  assert.deepStrictEqual(r.errors, []);
});

test("v389: the five other sheets (Copy workout to, Add instructions, a text such as Goals, Alternatives, Monthly report) wear the same top, the X in Cancel's place and the title in the middle, the main button kept; words typed ask first from the X, Escape and a slide down, the question over the sheet; Discard Changes closes", () => {
  const r = run("v389-five", "light", "402x874"), Q = { words: "Discard your changes?", onTop: true };
  assert.ok(!r.error, r.error);
  for (const k of ["pick", "note", "text", "alt", "rep"]) {
    assert.deepStrictEqual(X(r[k]), XWANT, k + ": the X at the top left (v388: Cancel at the foot, or none): " + JSON.stringify(r[k]));
    assert.deepStrictEqual([r[k].title.align, Math.abs(r[k].title.mid) <= 2, r[k].title.size, r[k].cancels], ["center", true, "17px", 0], k + ": the title in the middle at 17 points, no Cancel left: " + JSON.stringify(r[k]));
  }
  assert.deepStrictEqual([r.pick.closed, r.rep.closed], [true, true], "the client list and the report: the X closes at once (nothing typed)");
  for (const k of ["note", "text", "alt"]) assert.deepStrictEqual([r[k].asked, r[k].closed], [Q, true], k + ": words typed, the X asks, over the sheet; Discard Changes closes: " + JSON.stringify(r[k]));
  assert.deepStrictEqual([r.text.escAsked, r.text.escKept], [Q, { asked: null, up: true }], "Escape with words typed asks, as the X (v388 closed the sheet, the words lost); Escape again closes the question alone: " + JSON.stringify(r.text));
  assert.deepStrictEqual([r.text.pullAsked, r.text.afterPull], [Q, true], "a slide down with words typed springs back and asks (v388 sprang back with no word): " + JSON.stringify(r.text));
  assert.deepStrictEqual(r.errors, []);
});

test("v389 (the first full run): the question goes with the days however they close: the X asked with a date picked, then a sync closes the days under it (the workout deleted on the coach's other device, Bob found to be under 13): the question, its layer and its dim go too, the page within reach again (before: the question stayed up over the page)", () => {
  const r = run("v389-gone", "light", "402x874"), Q = { words: "Discard the dates you picked?", onTop: true }, gone = { up: false, asked: null, layer: { dq: false, dim: false, mainInert: false } };
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.asked.up, r.asked.asked, r.asked2.up, r.asked2.asked], [true, Q, true, Q], "(the setup) the X asked: " + JSON.stringify([r.asked, r.asked2]));
  assert.deepStrictEqual(r.deleted, gone, "the workout deleted: " + JSON.stringify(r.deleted));
  assert.deepStrictEqual(r.shut, gone, "Bob shut: " + JSON.stringify(r.shut));
  assert.deepStrictEqual(r.errors, []);
});

test("v389, check round 1: SA-1 asked again, the one question stays on top (a Mac's Return on the X a click focused takes the keyboard's place into it; a finger's tap on the dim as a slide down springs back closes its question, up since the lift as Apple's since 28 Dec 2026, and keeps the words; the X then asks again); SA-2 a tap on Discard Changes as a sync closes the days lands on nothing; SA-3 Alternatives' dim asks before a typed name goes, as its X and a slide down (before: the second question hung under the sheet, inert; the tap focused an exercise's name behind; the dim saved the name unasked)", () => {
  const r = run("v389-r1", "light", "402x874"), Q = { words: "Discard your changes?", onTop: true };
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.mac1.asked, r.mac1.layer.active], [Q, "noteNo"], "(the setup) the X clicked asks, Chrome's place on the X: " + JSON.stringify(r.mac1));
  assert.deepStrictEqual(r.mac2, { asked: Q, layer: { dq: true, inert: false, active: "row:Discard Changes" } }, "Return on the X: the question stays on top, the keyboard's place in it: " + JSON.stringify(r.mac2));
  assert.deepStrictEqual([r.macEsc.asked, r.macEsc.up], [null, "Keep elbows tucked"], "Escape then: the question goes, the words stay: " + JSON.stringify(r.macEsc));
  assert.deepStrictEqual(r.lifted, Q, "let go: the question, on top as soon as it is seen: " + JSON.stringify(r.lifted));
  assert.deepStrictEqual([r.spring.asked, r.spring.layer.dq, r.spring.up], [null, false, "Run a 5k"], "a tap on the dim as the slide springs back: the question goes, the words stay: " + JSON.stringify(r.spring));
  assert.deepStrictEqual([r.xAgain.asked, r.xAgain.layer.dq, r.xAgain.layer.inert], [Q, true, false], "the X then: one question, on top: " + JSON.stringify(r.xAgain));
  assert.deepStrictEqual([r.q.onTop, r.rowInBg], [true, true], "(the setup) the question over the days");
  assert.deepStrictEqual([r.clicked, r.sync], ["dpShield", { days: false, q: false, through: [], active: null, view: "training/t1" }], "the tap as Bob was shut lands on the cover, nothing behind: " + JSON.stringify([r.clicked, r.sync]));
  assert.deepStrictEqual(r.altTop, { asked: null, up: true }, "(a phone: the card right under the clock, a tap at its top does nothing): " + JSON.stringify(r.altTop));
  assert.deepStrictEqual(r.altDim, { asked: Q, up: true, alts: [] }, "Alternatives' dim (an iPad's) with a name typed asks, nothing saved: " + JSON.stringify(r.altDim));
  assert.deepStrictEqual(r.altAfter, { up: false, alts: [] }, "Discard Changes: closed, nothing saved: " + JSON.stringify(r.altAfter));
  assert.deepStrictEqual(r.errors, []);
});

test("v389, check round 1, SA-4: Move to's list a level down, as Files' Move sheet (measured on the iOS 27.2 simulator): the round back button with the chevron alone in the X's place (VoiceOver reads the folder it steps back to), the X at the right, both 16 in, the title in the middle; at the top the X at the left (before: \"‹ Templates\" sat over the X as a row of its own, the X 51 points down)", () => {
  const r = run("v389-up", "light", "402x874"), at = (o) => o && [o.l, Math.abs(o.t - 16) <= 1, o.w];
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([at(r.deep.up), r.deep.round, r.deep.name], [[16, true, 44], true, "Templates"], "a level down, the back button: " + JSON.stringify(r.deep));
  assert.deepStrictEqual([r.deep.x.r, Math.abs(r.deep.x.t - 16) <= 1, r.deep.x.w, r.deep.mid, r.deep.order], [16, true, 44, 0, ["pickUp", "pickTitle", "pickNo"]], "the X at the right, the title in the middle, VoiceOver's order back, title, X: " + JSON.stringify(r.deep));
  assert.strictEqual(r.res, "..", "the back button steps back");
  assert.deepStrictEqual([r.top.up, at(r.top.x), r.top.order, r.res2], [null, [16, true, 44], ["pickNo", "pickTitle"], null], "at the top: the X at the left, no back button; the X closes: " + JSON.stringify(r.top));
  assert.deepStrictEqual(r.errors, []);
});

test("v389: the question follows its X while the sheet moves (on an iPhone, words typed and the X tapped: the keyboard goes down and the sheet slides to the foot; measured on the iOS 27.2 simulator, the question had stayed where the X had been, pointing at nothing); played by a window 174 points shorter and back", () => {
  const r = run("v389-follow", "light", "402x874"), hung = (o) => [o.up, o.popTop - o.xBottom, o.popLeft - o.xLeft];
  assert.ok(!r.error, r.error);
  for (const o of r.phone) assert.deepStrictEqual([...hung(o), o.xTop], [true, 8, 0, 16], "a phone: the card stands right under the clock at any height of the window, its X 16 from its top, the question 8 under it: " + JSON.stringify(r.phone));
  assert.deepStrictEqual(hung(r.before), [true, 8, 0], "(the setup, an iPad) the question 8 under its X: " + JSON.stringify(r.before));
  assert.ok(r.after.xBottom < r.before.xBottom - 100, "(the setup) the X moved up: " + JSON.stringify(r.after));
  assert.deepStrictEqual(hung(r.after), [true, 8, 0], "the window shorter: the question still 8 under its X: " + JSON.stringify(r.after));
  assert.deepStrictEqual(hung(r.back), [true, 8, 0], "and back: " + JSON.stringify(r.back));
  assert.deepStrictEqual(r.errors, []);
});

test("v389, check round 2: SB-1 the days scrolled to their last week on a phone on its side, Escape's question in sight (its X brought into view, the question 8 under it); SB-2 a slide down's own question comes at the lift (as Apple's, since 28 Dec 2026) and hangs from where the X stands once the sheet is home; SB-3 the X in the sheet's own glass (dark: #3a3a3c, lighter than the sheet, as Time Away's); SB-4 a held Return presses no row; SB-5 the second Escape gives the box its keyboard's place back (before: the question above the screen; hung 91 points under the X; #1f1f1f, a hole; the words thrown away by the key's repeats; the place left on the X)", () => {
  const r = run("v389-r2", "light", "402x874"), near8 = (d) => Math.abs(d - 8) <= 1;
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.side && r.side.scrolled > 0, r.sidePicks], [true, 1], "(the setup) the days scrolled, a day of the last week picked: " + JSON.stringify([r.side, r.sidePicks]));
  assert.deepStrictEqual([r.sideQ.up, r.sideQ.xTop >= 0, near8(r.sideQ.dy), r.sideQ.dx, r.sideQ.asked], [true, true, true, 0, { words: "Discard the dates you picked?", onTop: true }], "SB-1: " + JSON.stringify(r.sideQ));
  assert.deepStrictEqual([r.during, r.spring.up, near8(r.spring.dy), r.spring.dx, r.spring.asked], [{ q: true, top: r.spring.popTop, down: true }, true, true, 0, { words: "Discard your changes?", onTop: true }], "SB-2: asked at the lift, the sheet still on its way home, and hung there from the first where the X stands at rest: " + JSON.stringify([r.during, r.spring]));
  assert.deepStrictEqual([r.glassLight, r.glassDark, r.upDark, r.sheetDark], ["rgb(248, 248, 248)", "rgb(58, 58, 60)", "rgb(58, 58, 60)", "rgb(28, 28, 30)"], "SB-3: the X and the back button in the sheet's glass (the phone's card in the colour of the other cards since 28 Dec 2026)");
  assert.deepStrictEqual(r.wideDark, ["rgb(58, 58, 60)", "rgb(44, 44, 46)"], "SB-3, an iPad: the same X, the sheet as it was");
  assert.deepStrictEqual(r.held, { asked: { words: "Discard your changes?", onTop: true }, up: "Keep elbows tucked", active: "row" }, "SB-4: Return held on the X asks once, its repeats press nothing: " + JSON.stringify(r.held));
  assert.deepStrictEqual([r.esc1.active, r.esc2], ["row", { asked: null, active: "textField", words: "Run a 5k" }], "SB-5: Escape, Escape: back in the box with the words: " + JSON.stringify([r.esc1, r.esc2]));
  assert.deepStrictEqual(r.errors, []);
});

test("v389, check round 3: SC-1 a scroll by hand takes the X out of sight and the question goes, the dates kept; SC-2 a box scrolled back under the question (as the keys go down) keeps it; SC-3 a touch on the days with the question up only closes it, as with Repeat's menu: a slide turns no month, End After held steps nothing (before: the question followed the X off the screen; a scroll inside the sheet closed it as it came up; the month turned and End After stepped to 14 under it)", () => {
  const r = run("v389-r3", "light", "402x874"), up = { up: true, dq: true }, gone = { up: false, dq: false };
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.side0, up, "(the setup) the question over the days, a phone on its side");
  assert.deepStrictEqual([r.sideSome.up, r.sideSome.dq, r.sideSome.x < 0], [false, false, true], "SC-1: the X scrolled out of sight, the question gone: " + JSON.stringify(r.sideSome));
  assert.deepStrictEqual([r.sideFoot.up, r.sideFoot.picks], [false, 1], "and the date kept: " + JSON.stringify(r.sideFoot));
  assert.ok(r.boxScrolled > 50, "(the setup) the instructions' box scrolled: " + r.boxScrolled);
  assert.deepStrictEqual([r.box0, r.boxBack], [up, up], "SC-2: the box scrolled back, the question stays");
  const month = new Date().getFullYear() + "-" + String(new Date().getMonth() + 1).padStart(2, "0");   // the probe's clock stands on the first of this month
  assert.deepStrictEqual(r.daysQ, { month, times: "4 times", q: true }, "(the setup) the question over the days, Repeat on");
  assert.deepStrictEqual(r.slid, { month, times: "4 times", q: false }, "SC-3: a slide only closes the question");
  assert.deepStrictEqual([r.daysQ2.q, r.held], [true, { month, times: "4 times", q: false }], "SC-3: End After's + held only closes it");
  assert.deepStrictEqual(r.errors, []);
});

test("v389, check round 4: SD-1 a sync's redraw under the question gives the keyboard's place back to the day it was on (Escape, Escape); SD-2 the sheet grown with no resize (a larger Text Size taken on coming back) moves the question with its X; SD-3 the X scrolled behind its own sheet's top edge, still on the screen, closes the question (before: the place went to the X; the question 104 points under its X; the question pointing into the page behind)", () => {
  const r = run("v389-r4", "light", "402x874");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual([r.picked, r.k1], [1, { q: true, active: "row" }], "(the setup) a day picked from the keyboard, Escape asks, its place in the question");
  assert.deepStrictEqual(r.k2, { q: false, active: r.d10, picks: 1 }, "SD-1: Escape again: back on the day, the date kept: " + JSON.stringify(r.k2));
  assert.deepStrictEqual([r.big0, r.phoneBig].map((o) => [o.up, o.dy, o.dx, o.xTop]), [[true, 8, 0, 16], [true, 8, 0, 16]], "a phone: the card stands right under the clock, its X where it was at a larger Text Size, the question 8 under it: " + JSON.stringify([r.big0, r.phoneBig]));
  assert.deepStrictEqual([r.wide0.up, r.wide0.dy, r.wide0.dx], [true, 8, 0], "(the setup, an iPad) the question 8 under its X");
  assert.ok(r.big1.xTop < r.wide0.xTop - 50, "(the setup) the X moved up as the sheet grew: " + JSON.stringify([r.wide0, r.big1]));
  assert.deepStrictEqual([r.big1.up, r.big1.dy, r.big1.dx], [true, 8, 0], "SD-2: still 8 under its X: " + JSON.stringify(r.big1));
  assert.deepStrictEqual([r.edge0.up, r.edge1.onScreen, r.edge1.xBottom <= r.edge1.sheetTop, r.edge1.q], [true, true, true, false], "SD-3: the X behind the sheet's edge, still on the screen: the question gone: " + JSON.stringify([r.edge0, r.edge1]));
  assert.deepStrictEqual(r.errors, []);
});
