// His ask of 29 Dec 2026, three pictures side by side: his own "Delete this chat?" sheet at the foot of the screen, Apple's "Remove …?" card in the
// middle of it, and Apple Fitness' red-on-red End Workout: "search the code for cards and delete buttons like this and all delete buttons you can find
// .... I want to move to consistency and deleting would be more like apple like the other picture accept the delete button would be all red ... my red".
// After the pictures: "For buttons I love red on red", "Make sure you are using my red and not apples", "I like the card consistency too and yes red on
// red", and of two reds shown, the lighter one ("Why would you mix two reds on reds ?"): one red on red everywhere.
// So every question the app asks, in his view and the client's app, is one card in the middle of the screen (askFirst, #askSheet.mid), Apple's own alert
// asked of iOS 27.2 itself that day: 320 wide, corners of 34, its words at the left, 30 in, its two buttons under each other, 48 high, 8 apart; it comes
// with the page's dim, from 1.2 of its size, and fades away, on one spring (critically damped, 22.86 a second, 404 ms). Until then a sheet slid up from the
// foot, its Delete a different red from the page's. The real page in headless Chrome (ask-card-probe.mjs), in parts side by side, each a process of its own.
// The delete buttons on the pages themselves: delete-buttons.test.js.
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const probe = (o) => new Promise((done, no) => execFile(process.execPath, [path.join(here, "ask-card-probe.mjs"), JSON.stringify(o)], { encoding: "utf8", timeout: 480000, maxBuffer: 1 << 26 }, (e, out) => { try { done(JSON.parse(out.trim().split("\n").pop())); } catch (_) { no(e && e.killed ? new Error("the probe was stopped after 480 s (a Mac this busy?): " + JSON.stringify(o)) : e || new Error("no answer: " + out.slice(0, 300))); } }));
const RUNS = {                                                        // his iPhone's app is 402 by 812; `clock`: a browser that draws the page under its clock (62) and home bar (34); root: the Text Size
  dark: { dark: true, scenes: ["look", "ground", "motion", "turns", "shapes", "second", "strip"] }, light: { dark: false, scenes: ["ground", "strip", "alert", "after"] }, lightWays: { dark: false, scenes: ["ways"] }, lightUnseen: { dark: false, scenes: ["unseen"] }, lightToo: { dark: false, scenes: ["keys", "over", "still"] }, calm: { calm: true, scenes: ["calm", "gone"] },
  small: { width: 320, height: 568, root: 24, dark: true, scenes: ["long", "fits"] }, side: { width: 812, height: 375, scenes: ["long", "fits"] }, sideWays: { width: 812, height: 375, scenes: ["ways"] }, sideUnseen: { width: 812, height: 375, scenes: ["unseen"] }, clock: { width: 402, height: 874, root: 24, safe: [62, 34], scenes: ["long", "fits"] },
  mac: { width: 1280, height: 800, touch: false, scenes: ["look", "long", "strip", "typed", "wheel", "after"] }, macWays: { width: 1280, height: 800, touch: false, scenes: ["ways"] }, macUnseen: { width: 1280, height: 800, touch: false, scenes: ["unseen"] }, darkChosen: { dark: false, theme: "dark", scenes: ["look"] }, lightChosen: { dark: true, theme: "light", scenes: ["look"] } };
let ran; const run = () => (ran ||= (async () => { const names = Object.keys(RUNS), out = {}, one = async () => { while (names.length) { const n = names.shift(); out[n] = await probe(RUNS[n]).catch((dead) => ({ dead })); } }; await Promise.all([one(), one(), one(), one()]); return out; })());   // (four at a time, made once, by the first test that asks: a probe that dies fails the tests that read it, never the others)
const scene = async (r, n) => { const got = (await run())[r]; if (got.dead) throw got.dead; assert.deepStrictEqual(got.errors, [], r + ": no error on the page"); const s = got.scenes[n]; assert.ok(s && !s.error, r + ", " + n + ": " + (s && s.error)); return s; };
const near = (a, b, d, w) => assert.ok(Math.abs(a - b) <= d, w + ": " + a + ", not " + b), J = JSON.stringify, HOME = ["sheet-bg mid", "", "", false, false], STANDS = ["sheet-bg mid card-in", "", "", false, true];   // (its layer's classes and own style, its card's, out of reach, drawn): closed, nothing left on it; up
const RED = { dark: { ink: "rgb(232, 115, 126)", soft: "rgba(224, 100, 112, 0.24)" }, light: { ink: "rgb(166, 58, 70)", soft: "rgba(166, 58, 70, 0.16)" } };   // his red on red (the lighter of the two he was shown)
const LOOK = { dark: { card: "rgba(58, 58, 60, 0.6)", no: "rgba(255, 255, 255, 0.13)", ground: "rgb(35, 35, 36)", ink: "rgb(255, 255, 255)", sub: "rgba(235, 235, 245, 0.7)", glass: "blur(12px)", dim: "rgba(0, 0, 0, 0.48)" }, light: { card: "rgba(247, 247, 247, 0.75)", no: "rgba(120, 120, 128, 0.24)", ground: "rgb(234, 234, 234)", ink: "rgb(29, 29, 31)", sub: "rgba(60, 60, 67, 0.8)", glass: "blur(20px) saturate(1.8)", dim: "rgba(0, 0, 0, 0.2)" } };

test("every question is one card in the middle of the screen, his view and the client's: Apple's alert, 320 wide, corners of 34, its words at the left, the act over Cancel, both 48 high; see-through, dark and light, on a phone and a computer, and by the look chosen in Settings, whatever the phone's own", async () => {
  for (const [r, look, W, H] of [["dark", "dark", 402, 812], ["mac", "light", 1280, 800], ["darkChosen", "dark", 402, 812], ["lightChosen", "light", 402, 812]]) {
    const s = await scene(r, "look"), L = LOOK[look]; assert.deepStrictEqual(Object.keys(s), ["his", "hers", "purple", "bare"], r); assert.deepStrictEqual(s.hers, s.his, r + ": the client's is his");
    for (const [n, c] of Object.entries(s)) {
      const at = r + ", " + n, [x, y, w, h] = c.card; assert.strictEqual(w, 320, at); near(x + w / 2, W / 2, 0.6, at + ": in the middle"); near(y + h / 2, H / 2, 0.6, at + ": of the screen");
      assert.deepStrictEqual([c.corner, c.line, c.glass, c.dim, c.fill.card, c.fill.no], [["34px", "24px", "24px"], ["0px", "0px"], L.glass, L.dim, L.card, [L.no, L.ground]], at); assert.notStrictEqual(c.edge, "none", at + ": its fine edge");
      assert.deepStrictEqual([c.title[0] - x, c.type.title], [30, ["17px", "600", "22px", L.ink, "left"]], at + ": the title 30 in"); near(c.title[1] - y, 21.33, 0.1, at + ": and 21 down");
      if (n === "bare") assert.strictEqual(c.text, null, at + ": nothing to add, no empty line"); else assert.deepStrictEqual([c.text[0] - x, c.type.text], [30, ["15px", "400", "20px", L.sub, "left"]], at + ": the words under it");
      assert.deepStrictEqual([c.yes[0] - x, c.yes[2], c.yes[3], c.no[0] - x, c.no[2], c.no[3]], [16, 288, 48, 16, 288, 48], at + ": its buttons, 16 in, as wide as it lets them"); near(c.no[1] - c.yes[1], 56, 0.05, at + ": 8 apart"); near(y + h - c.no[1] - 48, 16, 0.1, at + ": 16 up from its foot"); assert.deepStrictEqual(c.mid, [0, 0], at + ": their words in the middle"); assert.deepStrictEqual([c.type.no, c.words[3]], [["17px", "500", "20px", L.ink, "center"], "Cancel"], at);
      assert.deepStrictEqual(c.role, ["alertdialog", "true", "askTitle", "askText"], at + ": said to VoiceOver as an alert, by its title and its words");
    }
  }
});

test("a question that deletes has his red on red, the very one of the delete buttons on the pages; one that does not (Start over) has his purple", async () => {
  for (const [r, look] of [["dark", "dark"], ["mac", "light"], ["darkChosen", "dark"], ["lightChosen", "light"]]) {
    const s = await scene(r, "look"); for (const n of ["his", "hers", "bare"]) assert.deepStrictEqual([s[n].type.yes, s[n].fill.yes, s[n].red], [["17px", "500", "20px", RED[look].ink, "center"], [RED[look].soft, LOOK[look].ground], [RED[look].ink, RED[look].soft]], r + ", " + n);
    assert.deepStrictEqual([s.purple.type.yes, s.purple.fill.yes, s.purple.words[2]], [["17px", "500", "20px", "rgb(255, 255, 255)", "center"], ["none", "rgb(111, 107, 153)"], "Start over"], r + ": purple");
    assert.deepStrictEqual(Object.values(s).map((c) => c.waits), Array(4).fill("1"), r + ": as it will be from the first, though it takes no press for a third of a second (it would brighten as the card settles)");
  }
});

const lum = (c) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }, contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, nums = (s) => s.match(/\d+/g).slice(0, 3).map(Number);
test("whatever lies right behind the see-through card, its words are read and its two buttons keep their colours: Delete workout is asked with the page's + Add exercise behind it, white in the dark and black in the light, and the red word faded into it (1.8 to 1); Remove the video? right over that video, and its grey message faded too (2.4 to 1); the card beside them lets it through, as Apple's", async () => {
  for (const look of ["dark", "light"]) {
    const s = await scene(look, "ground"), [yes, no, card, words] = s.behind, far = (a, b) => Math.max(...a.map((v, k) => Math.abs(v - b[k])));
    assert.ok(far(yes, s.bare[0]) <= 2 && far(no, s.bare[1]) <= 2, look + ": the same over the bare page and over it, " + J(s)); assert.ok(far(card, s.bare[2]) > 30, look + ": it does lie behind the card, " + J(s));
    const c = contrast(nums(RED[look].ink), yes); assert.ok(c >= 3.8, look + ": Delete's word on it, " + c.toFixed(2) + " to 1"); assert.ok(contrast(nums(LOOK[look].ink), no) >= 7, look + ": Cancel's");
    const [r, g, b, a] = LOOK[look].sub.match(/[\d.]+/g).map(Number), grey = (px) => contrast([r, g, b].map((v, k) => a * v + (1 - a) * px[k]), px);
    assert.ok(grey(words) >= 3.7 && grey(s.bare[3]) >= 4.5, look + ": its message, over it " + grey(words).toFixed(2) + ", over the bare page " + grey(s.bare[3]).toFixed(2)); assert.ok(contrast(nums(LOOK[look].ink), words) >= 7, look + ": its title");
  }
});

const W0 = 22.855, gone = (ms) => (1 + W0 * ms / 1000) * Math.exp(-W0 * ms / 1000), T = [0, 50, 100, 200, 300, 403.9];   // Apple's spring: what is left of the way after so many ms
const film = (at, f, dim, up) => { assert.ok(f, at + ": it moves"); assert.deepStrictEqual([f.parts, f.starts, f.ms, f.shade], [2, 1, [404], dim], at + ": the card and the page's dim, begun together, 404 ms"); f.at.forEach(([o, size, shade, x, y, put], k) => { const w = at + ", " + T[k] + " ms", want = T[k] > 403 ? (up ? 1 : 0) : up ? 1 - gone(T[k]) : gone(T[k]); near(o, want, 0.012, w + ": how much of it is there"); assert.strictEqual(shade, o, w + ": the dim with it"); near(size, up ? 1.2 - 0.2 * o : 1, 0.001, w + ": its size"); near(x, f.at[0][3], 0.05, w); near(y, f.at[0][4], 0.05, w + ": about its own middle"); assert.strictEqual(put, "none", w + ": it slides nowhere"); }); };

test("it comes and goes as Apple's alert, asked of iOS 27.2 itself: with the page's dim, from 1.2 of its size, on one spring 404 ms long; answered, both fade away, the card at its own size. The answer is there at once, the page under a finger again at once, and nothing is left on it", async () => {
  const s = await scene("dark", "motion"); assert.deepStrictEqual(Object.keys(s), ["Cancel", "Delete", "Escape"]);
  for (const [n, m] of Object.entries(s)) {
    film(n + ", coming", m.up, LOOK.dark.dim, true); film(n + ", going", m.down, LOOK.dark.dim, false); assert.deepStrictEqual([m.rest[0].slice(0, 3), m.rest[1], m.rest[2]], [[1, 1, null], LOOK.dark.dim, STANDS], n + ": at rest");
    assert.deepStrictEqual(m.at, { answer: n === "Delete", asking: false, hidden: true, drawn: true, inert: true, page: 0, front: 61, under: true }, n + ": the moment it is answered"); assert.deepStrictEqual(m.left, HOME, n + ": after");
  }
});

test("turned round on its way it never jumps: answered while it still comes, it fades from what is there; asked again while it still fades, it comes back from there, at the size it has, the new words on it, under a finger and Cancel ready for Return", async () => {
  const s = await scene("dark", "turns"); assert.ok(s.was[0] > 0.6 && s.was[0] < 0.7 && s.was[1] > 1.06 && s.was[1] < 1.08, J(s.was)); assert.deepStrictEqual(s.from, s.was, "closed at 100 ms: from there"); assert.ok(s.mid[0] < 0.3 && s.mid[1] === s.was[1] && s.mid[2] === s.mid[0], J(s.mid));
  assert.deepStrictEqual(s.now, [false, "Delete this note?", "askNo"]); assert.deepStrictEqual(s.again, s.mid, "asked again: from there"); assert.ok(s.on[0] > 0.7 && s.on[1] < s.again[1] && s.on[1] > 1, J(s.on)); assert.deepStrictEqual([s.rest[0].slice(0, 3), s.rest[1], s.left], [[1, 1, null], STANDS, HOME]);
});

test("with Reduce Motion on the phone it is there at once and gone at once", async () => { const s = await scene("calm", "calm"); assert.deepStrictEqual([s.up[0], s.up[1].slice(0, 3), s.up[2], s.out], [0, [1, 1, null], LOOK.light.dim, [false, 0, HOME]]); });

test("only its red button does it: Cancel, a tap anywhere beside it and Escape answer no; its words, a pull, a drag beside it, the second press of a double tap on what asked it, and any press made before it could be seen answer nothing, the card where it was: a finger upright and on its side, a mouse", async () => {
  for (const r of ["light", "side", "mac"]) {
    const s = { ...(await scene(r + "Ways", "ways")), ...(await scene(r + "Unseen", "unseen")) }, no = [false, true, "training", false], still = ["nothing", false, "training", true];
    assert.deepStrictEqual([s.yes, s.no, s.above, s.below, s.words, s.esc], [[true, true, "training", false], no, no, no, still, no], r + " (its answer, closed, the page behind, asking)"); assert.deepStrictEqual([s.twice, s["twice beside"]], [["askYes", "nothing", true, false], ["askSheet", "nothing", true, false]], r + ": a double tap");
    assert.deepStrictEqual([s["early no"], s["early yes"], s["early beside"], s["early key"]], [[still, no], [still, no], [still, no], no], r + ": the second press on Cancel, on the red button, beside the card: nothing, and Cancel answers after; Return, a key, answers at once");
    assert.deepStrictEqual([s["late yes"], s["late no"], s["late beside"]], [[still, no], [still, no], [still, no]], r + ": that press heard late, the page busy as the question came up: nothing either"); assert.deepStrictEqual(s.clock, [[still, no], [no]], r + ": whatever a clock says, the next press a second and a half on, and the first one if its time is none at all");
    assert.deepStrictEqual(s.unheard, no, r + ": a press whose beginning the page never hears (VoiceOver's) answers the first time");
    assert.deepStrictEqual([s["unseen yes"], s["unseen no"], s["unseen beside"]], [[still, no], [still, no], [still, no]], r + ": pressed twice more while the page stood still, the question not on the screen yet: nothing");
    assert.deepStrictEqual([s["thrice yes"], s["thrice no"], s["thrice beside"]], [[still, no], [still, no], [still, no]], r + ": three quick presses in a row, the first of them what asked: nothing, and the next one answers (check round 4 of 30 Dec 2026: the third deleted unread)");
    if (r === "mac") assert.deepStrictEqual([s["slow yes"], s["slow no"], s["slow beside"], s["off title"], s["off yes"]], [[still, no], [still, no], [still, no], [still, no], [still, no]], "a slow double click's second, half a second on: nothing; pressed on its words or on Delete and let go beside the card: nothing");
    if (r !== "mac") for (const [n, w] of [["half", "its words drawn and its card not yet begun to come"], ["net", "its card put in its place by the clock, the page having stood still for longer than all of its way in"], ["after", "the page standing still on after that, nothing drawn"], ["between", "the page standing still in the first frame that shows it so"], ["own", "the page standing still in the very frame that gave the card its start"]]) assert.deepStrictEqual(s[n + " yes"], [still, no], r + ": pressed once more with " + w + ": nothing");
    if (r !== "mac") assert.deepStrictEqual([s.pull, s.scroll], [[1, ...still], [0, ...still]], r + ": pulled, it stands (Apple's alert too); dragged beside, the page does not scroll");
  }
});

test("the second press of a double one that answers finds the question gone and the page's own buttons right behind it (Skip workout opened unasked behind Cancel): it lands on nothing and takes no typing box, by the computer's own count, a slow double click's nearly half a second on, or by when it was made, a page busy as the question goes; a press of its own, as long after, does what it says, a double click of its own too, and VoiceOver's; and whatever a clock says, a press a second and a half on does, or at once where it says no time at all", async () => {
  const none = (said) => [said, 0, false]; assert.deepStrictEqual(await scene("light", "after"), { "late yes": none(true), "late no": none(false), "late beside": none(false), "own no": [false, 0, true], "own no button": [false, 1, true], "unheard no button": [false, 1, true] }, "a finger (the answer, the presses that reached the page behind, the keyboard there)");
  const m = await scene("mac", "after"); assert.deepStrictEqual(m, { "slow yes": none(true), "slow no": none(false), "slow beside": none(false), "late no": none(false), "own no": [false, 1, true], "twice no": [false, 2, true], "elsewhere no": [false, 2, true], "ahead no": [false, 1, true], "asleep no": [false, 1, true], menu: [1, 1] }, "a mouse (menu: a row of a menu picked, no question: the page behind takes that second click, as before; elsewhere: a button pressed three times right after the answer, the first within its 350 ms, stayed dead for a second and a half: check round 4 of 30 Dec 2026)");
});

test("a finger drawn over the question, up or down, on its words, its buttons, its edge or beside it, moves nothing behind it (in Safari the page scrolled away under it); words longer than the card still scroll, on a phone turned or with a larger Text Size while it is up too", async () => {
  const s = await scene("lightToo", "still"); assert.strictEqual(s.page, 600, "the workout behind, scrolled"); assert.deepStrictEqual(s.moved, { title: [0, 0], words: [0, 0], Delete: [0, 0], Cancel: [0, 0], edge: [0, 0], beside: [0, 0] }, "the page behind, after a drag up and one down"); assert.deepStrictEqual(s.up, [true, true]);
  const whole = [false, 0], long = [true, 0]; assert.deepStrictEqual(s.long, { up: whole, side: long, back: whole, large: long, small: whole }, "24 lines, a drag up over them (they scrolled, the page behind by): whole upright, longer than the card on its side and at a large Text Size");
});

test("nor does a mouse's wheel, beside it or on it (beside it the page ran by behind it); words longer than the card scroll under it, and a pinch is left to the browser", async () => {
  const s = await scene("mac", "wheel"), none = [0, 0]; assert.deepStrictEqual([s.page, s.free], [400, true], "the page scrolls while nothing is asked"); assert.deepStrictEqual(s.moved, { title: none, words: none, Delete: none, Cancel: none, edge: none, beside: none }, "the page behind, after a turn up and one down");
  assert.deepStrictEqual([s.pinch, s.up, s.long], [[true, false], [true, true], [true, 0]], "a wheel held back, a pinch (a wheel with Control) not; the question as it was; 60 lines scrolled, the page behind not");
});

test("the keyboard: Cancel has the place, its ring only once a key was used; Tab goes round its two buttons and never to the page behind; Return and Escape delete nothing and give the place back to the button that asked", async () => {
  const s = await scene("lightToo", "keys"); assert.deepStrictEqual(s.finger, ["askNo", false], "asked by a finger: no ring"); assert.deepStrictEqual([...new Set(s.tab.map((x) => x[0]))].sort(), ["askNo", "askYes", "body"], "Tab: " + J(s.tab)); assert.ok(s.tab.every(([id, ring]) => ring === (id !== "body")), J(s.tab));
  assert.deepStrictEqual([s.opened, s.enter, s.esc], [["askNo", true], [true, true, "delTraining"], [true, true, "delTraining"]]);
});

test("asked over a card (Delete in a note's card), it stands over it as Apple's alert over a sheet: the card where it was and as wide, out of reach, a dim of the question's own over the card, the page and the strip under the clock (196 to 157 in light); answered, all as before; both closed in one go, nothing is left", async () => {
  const { up, cancel, both } = await scene("lightToo", "over"), ONE = ["rgb(196, 196, 196)", "#c4c4c4,#000000"]; film("over a card", up.film, LOOK.light.dim, true); film("over a card, going", cancel.film, LOOK.light.dim, false);
  assert.deepStrictEqual({ ...up, film: 0 }, { film: 0, one: ONE, two: ["rgb(157, 157, 157)", "#9d9d9d,#000000"], same: true, marks: ["ask-up", "card-up"], front: [61, 60], inert: true, dims: [LOOK.light.dim, LOOK.light.dim], hit: "askSheet" });
  assert.deepStrictEqual({ ...cancel, film: 0 }, { film: 0, same: true, strip: ONE, up: true, inert: false, page: true, marks: ["card-up"], left: HOME }); assert.deepStrictEqual(both, [false, ["rgb(245, 245, 245)", "#f5f5f5,#000000"], HOME]);
});

test("the strip under the clock is as dark as the page while the question is up, and the page's own colour again after; on a computer it is left alone", async () => {
  const PAGE = "rgb(245, 245, 245)", bar = (c) => c + ",#000000"; assert.deepStrictEqual(await scene("light", "strip"), { page: [PAGE, bar("#f5f5f5")], up: ["rgb(196, 196, 196)", bar("#c4c4c4")], marks: ["card-up"], gone: [PAGE, bar("#f5f5f5")] });
  const d = await scene("dark", "strip"); assert.deepStrictEqual([d.page[0], d.up[0], d.gone[0]], ["rgb(0, 0, 0)", "rgb(0, 0, 0)", "rgb(0, 0, 0)"]); const m = await scene("mac", "strip"); assert.deepStrictEqual([m.page, m.up, m.gone], [[PAGE, bar("#f5f5f5")], [PAGE, bar("#f5f5f5")], [PAGE, bar("#f5f5f5")]]);
});

test("words longer than the screen (a note quoted, all that a client's delete takes with it) scroll in the card, its title first, its two buttons always in sight; the card keeps 16 points from the screen's top and foot, from under the clock and over the home bar too, and the next question begins at its top: the smallest phone at a large Text Size, a phone on its side, a computer", async () => {
  for (const [r, top, foot] of [["small", 0, 0], ["side", 0, 0], ["clock", 62, 34], ["mac", 0, 0]]) {
    const s = await scene(r, "long"), [, y, , h] = s.card; near(y, top + 16, 0.6, r); near(s.H - y - h, foot + 16, 0.6, r); assert.ok(s.more > 60 && s.top === 0 && !s.wide, r + ": " + J(s)); near(s.no[1] + s.no[3], y + h - 16, 0.6, r + ": Cancel at its foot"); near(s.yes[1] + s.yes[3], s.no[1] - 8, 0.6, r); assert.ok(s.words[1] + s.words[3] <= s.yes[1] - 18, r + ": the words end over the buttons");
    assert.ok(s.moved >= 60 && s.stood && s.page === 0, r + ": they scroll, the card and the page still, " + J([s.moved, s.stood, s.page])); assert.strictEqual(s.again, 0, r + ": the next one at its top");
  }
  for (const [r, top, foot] of [["small", 0, 0], ["side", 0, 0], ["clock", 62, 34]]) { const s = await scene(r, "fits"); assert.deepStrictEqual([s.cut, s.yes[3] >= 48, s.no[3] >= 48], [[false, false, false], true, true], r + ": a short one whole"); near(s.card[1] + s.card[3] / 2, (top + s.H - foot) / 2, 0.6, r + ": in the middle of what the clock and the home bar leave"); near(s.card[2], Math.min(320, s.W - 32), 0.1, r); }
});

test("the sheet that asks for a name (New folder) still stands on the keyboard at the foot; one straight after the other, each has its own look and nothing of the other's, however soon; a question asked while another is up answers that one no", async () => {
  const s = await scene("dark", "shapes"), ASK = [true, "alertdialog", 320, "blur(12px)", "1", "none", true, false, true, ""], NAME = [false, "dialog", 402, "none", "1", "none", false, true, false, ""];
  assert.deepStrictEqual([s.asked, s.named], [ASK, NAME]); assert.deepStrictEqual(s.nameAfter, [[false, "askInput"], NAME, ["sheet-bg card-in", "", "", false, true]], "a name asked for while the question still fades"); assert.deepStrictEqual(s.askAfter, [[false, "askNo"], ASK, STANDS, HOME], "a question while the name's sheet still slides away");
  assert.deepStrictEqual(await scene("mac", "typed"), { out: true, kept: ["nothing", true, "Rehab after knee surgery"], closed: [false, false] }, "a name typed, its words selected with the mouse and let go beside the sheet: it stays, the name in it (check round 4 of 30 Dec 2026: gone, the name with it); a press beside it closes it");
  assert.deepStrictEqual(await scene("dark", "second"), { at: [false, null, "Two?", false, false], end: [false, true, true, false, 0] });
});

test("its page gone meanwhile (the client, or the workout, deleted on his other device; on the client's own page, their card and History): the question goes with it, answered no, and so do a workout's preview, the Skip sheet, the day picker, their gym's note sheet and a menu of that page; nothing stays over the Clients list or out of reach; and with another client's page up by the time Delete Client is answered, nobody is deleted", async () => {
  const s = await scene("calm", "gone"); for (const [n, id, said] of [["a client's question", "askSheet", false], ["Delete Client on the card", "askSheet", null], ["a question on History", "askSheet", false], ["the Skip sheet", "skipSheet", null], ["the day picker", "datePick", null], ["their gym's note sheet", "postSheet", null], ["a menu", "whenBg", null], ["a workout's preview", "pvSheet", null], ["a question over the preview", "pvSheet,askSheet", false], ["a workout's question", "askSheet", false], ["an exercise's note sheet, nothing said yet", "postSheet", null], ["the same in the client's own app", "postSheet", null], ["the same as the record is shut (a child with no parent's answer)", "postSheet", null]]) assert.deepStrictEqual(s[n], { up: id.split(","), said, left: [], ...(/own app|is shut/.test(n) ? { view: "client", page: "vClient" } : { view: "clients", page: "vClients" }), asking: false, inert: 0 }, n);
  assert.deepStrictEqual([s.moved[0].startsWith("Delete "), ...s.moved.slice(1)], [true, true, true, true], "another client's page meanwhile: " + JSON.stringify(s.moved));
});

test("one question at a time: a phone alert tapped while Delete Package is asked over a card with something changed in it: that question is answered no and gone, and then the card's own Discard asks, alone; kept, the card is as he left it; discarded, on to the message, the package still there", async () => {
  const s = await scene("light", "alert"), up = { question: true, card: true, bubble: null, asking: true, name: "In-home 11" }, one = { ...up, question: false, bubble: "Discard your changes?" };
  assert.deepStrictEqual(s, { kept: { asked: up, then: one, end: { ...one, bubble: null, view: "clients", packages: 1 } }, discarded: { asked: up, then: one, end: { ...one, card: false, bubble: null, asking: false, view: "client c1", packages: 1 } } });
});

test("no question is asked any other way: every one goes through askFirst, no browser pop-up and no Delete | Keep of its own in a page; the words say the same thing the same way", () => {
  assert.deepStrictEqual([...src.matchAll(/(?<![\w.$])(?:window\.)?(?:confirm|alert|prompt)\(/g)].map((m) => src.slice(Math.max(0, m.index - 40), m.index + 40)), [], "no browser pop-up");
  assert.deepStrictEqual([...src.matchAll(/\blabel: ["'`][^"'`]*\?["'`]/g)].map((m) => m[0]), [], "nor a menu whose rows are the question and its answer");
  for (const old of ["delClientConfirm", "delClientYes", "delClientNo", "danger-row", "childDelLi"]) assert.ok(!html.includes(old) && !src.includes(old), old + " is gone");
  assert.ok(html.includes('<div class="sheet-bg mid" id="askSheet" hidden><div class="sheet low ask confirm-sheet" role="alertdialog"') && html.includes('<button class="btn quiet" id="askNo" type="button">Cancel</button>'), "one card, Cancel its way out");
});

// every question as main.js asks it: the whole of what askFirst( is given, its strings, templates and comments stepped over
const asks = (by = "askFirst") => { const out = []; for (const m of src.matchAll(new RegExp("(?<!function )(?<![\\w.$])" + by + "\\(", "g"))) {
  const line = src.slice(src.lastIndexOf("\n", m.index) + 1, m.index); if (/(^|\s)\/\/ /.test(line.replace(/"[^"]*"/g, "")) || line.lastIndexOf("/*") > line.lastIndexOf("*/")) continue;   // (named in a comment)
  let i = m.index + m[0].length, d = 1, q = ""; const from = i; for (; i < src.length && d; i++) { const c = src[i]; if (q) { if (c === "\\") i++; else if (c === q) q = ""; } else if (c === "/" && src[i + 1] === "*") i = src.indexOf("*/", i) + 1; else if ('"`'.includes(c)) q = c; else if ("([{".includes(c)) d++; else if (")]}".includes(c)) d--; }
  out.push({ n: src.slice(0, m.index).split("\n").length, s: src.slice(from, i - 1).replace(/\\u2019/g, "’").replace(/\\u201c/g, "“").replace(/\\u201d/g, "”") }); } return out; };

test("nor through the app's two other small cards: askChoice (a permission, a message with an OK) never offers to delete, and the bubble on a card's X only ever asks whether to discard what was typed", () => {
  const goes = /\b(?:yes|no): (?:[^{},]*[^\w ] ?)?["'`](?:Delete|Remove|Erase|Discard|Drop|Stop|Turn Off|Replace|Restore)\b/, own = asks("askChoice"), bubbles = asks("askDiscard"); assert.ok(own.length >= 25 && bubbles.length >= 7, own.length + ", " + bubbles.length);
  assert.deepStrictEqual(own.filter((a) => goes.test(a.s) || (/\btitle: (?:[^{},]*[^\w ] ?)?["'`](?:Delete|Remove|Erase)\b/.test(a.s) && !/\bone: true\b/.test(a.s))).map((a) => a.n + ": " + a.s), []);   // (one: true, a message with an OK: how a sign-in is deleted by hand)
  assert.deepStrictEqual([...new Set(own.filter((a) => !/^\s*\{/.test(a.s)).map((a) => /^\s*(\w+)/.exec(a.s)[1]))].sort(), ["CHOICE_WORDS", "KID_WORDS", "PAUSED_NOTE", "healthState", "keptWords", "minor", "youngRec"], "words made elsewhere, each looked at by eye: none deletes"); const words = src.slice(src.indexOf("const CHOICE_WORDS = {"), src.indexOf("const PRIV_GLYPH")); assert.ok(words.length > 3000 && !goes.test(words), "nor any of the questions kept in one place"); assert.deepStrictEqual(bubbles.flatMap((a) => [...a.s.matchAll(/"([^"]*\?)"/g)].map((m) => m[1])).filter((w) => !w.startsWith("Discard ")), []);
});

test("the red button is for what takes something away (Delete, Remove, Discard, Drop, Stop storing ...), the app's purple for what does not: Start over, Finish early, Skip all (they move to History)", () => {
  const all = asks().filter((a) => a.s.trim().startsWith("{") && !/input: \{/.test(a.s)), takes = (s) => /(?:title|yes): (?:[^{}]*[^\w ] ?)?"(?:Delete|Remove|Discard|Drop|Mark|Stop|Turn [Oo]ff|Replace|Restore|Sign Out)\b/.test(s), red = (s) => !/red: false/.test(s);
  assert.deepStrictEqual(all.filter((a) => red(a.s) && !takes(a.s)).map((a) => a.n + ": " + a.s), [], "red, though it takes nothing away"); const calm = all.filter((a) => !red(a.s)).map((a) => a.s); assert.ok(calm.length >= 5, "purple ones: " + calm.length); assert.deepStrictEqual(calm.filter(takes), [], "purple, though it takes something away");
  for (const w of ['"Skip "', '"Start over "', '"Finish this workout early?"']) assert.ok(calm.some((s) => s.includes("title: " + w)), w + " is purple");
});

test("what they say: what goes for good “can’t be brought back”, in those words and no others; the few that say something else instead say what is kept, or that it can be entered again; the button that gives up is always Cancel", () => {
  const all = asks(); assert.ok(all.length >= 50, "found: " + all.length); assert.deepStrictEqual(all.filter((a) => /undone|permanent|for good|for ever|forever|cannot|get it back|no way back/i.test(a.s)).map((a) => a.n + ": " + a.s), [], "said one way");
  const del = all.filter((a) => /title: (?:[^,]*\? )?"(?:Delete|Remove this photo)/.test(a.s)), ELSE = [/Delete Date of Birth\?/, /from the database\?/, /title: "Delete “" \+ f\.name \+ "”\?", text/, /from this template\?/, /written meanwhile\?/, /It goes from this exercise and from Coaching/];   // (enter it again; the workouts keep the name; a folder's templates move; off this workout or template; the card's own note box, which nobody sees since v346)
  assert.ok(del.length >= 28, "the ones that delete: " + del.length); const text = src.slice(src.indexOf("async function deleteNode"), src.indexOf("async function deleteNode") + 2400);
  for (const a of del) if (!ELSE.some((r) => r.test(a.s))) assert.ok(/can’t be brought back/.test(a.s) || /\btext, yes: "Delete " \+ \(k === 1/.test(a.s), a.n + ": " + a.s);
  const many = src.split("\n").find((l) => /yes: "Delete " \+ \(k === 1 \? Noun/.test(l)), at = src.indexOf(many); assert.ok(/can\\u2019t be brought back|can’t be brought back/.test(src.slice(at - 1600, at)), "several notes picked with Select: their words are put together just before"); assert.ok(text.length > 100, "a folder's own words");
  assert.ok(!/askNo"\)\.textContent = /.test(src), "Cancel is never renamed");
});
