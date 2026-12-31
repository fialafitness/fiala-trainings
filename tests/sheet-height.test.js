// His ask of 28 Dec 2026, his note card and Calendar's event side by side in one picture: "every single card I have like this .. the one on the right is
// apples a the other mine ... I need mine to go as high as apples ... you have access to simulator and everything so build it exactly as Apple on every
// single card .. make sure not to leave out any". His stood 86 points under the top of the screen, Apple's 62. Measured on the iPhone 17 simulator
// (iOS 27.2), seven of Apple's cards (Calendar's New Event, Reminders' Details, Fitness' Account, Files' Move, Health's Edit Pinned List and two of its
// periods): each starts 62.0 points down, under the clock's strip, however little is in it; corners of 38; no line along the top and no shadow; in light
// the page behind 20% darker (white 255 to 204), the strip under the clock with it. In the app on the Home Screen that strip is outside the page, so a
// card at Apple's height starts at the page's own top. The low cards (Skip, Finish early, New folder: `low`) stay as tall as their words, with the same
// cross and colours since 30 Dec 2026 (the owner: "Card stays low .. it think it's better"; the rest about them: low-cards.test.js); "Delete …?" and
// every other plain question is Apple's alert since 29 Dec 2026, a card in the middle of the screen (`mid`; the rest about it: ask-card.test.js).
// Every card (card-list.js), every window, dark and light: sheet-height-probe.mjs, in parts side by side, each a process of its own.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { CARDS } from "./card-list.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const probe = (o) => new Promise((done, no) => execFile(process.execPath, [path.join(here, "sheet-height-probe.mjs"), JSON.stringify(o)], { encoding: "utf8", timeout: 200000, maxBuffer: 1 << 26 }, (e, out) => { try { done(JSON.parse(out.trim().split("\n").pop())); } catch (_) { no(e && e.killed ? new Error("the probe was stopped after 200 s (a Mac this busy?): " + JSON.stringify(o)) : e || new Error("no answer: " + out.slice(0, 300))); } }));
const N = 3, PARTS = [{ what: "moves" }, { what: "press" }, { what: "bar" }, { what: "over" }, { what: "tops", part: [0, 2] }, { what: "tops", part: [1, 2] }]; let ran; const run = () => (ran ||= (async () => { const got = await Promise.all([...Array.from({ length: N }, (_, k) => probe({ part: [k, N] })), ...PARTS.map(probe)]), rest = got.slice(N), moves = Object.assign({}, ...rest, { tops: Object.assign({}, ...rest.map((r) => r.tops)) }); return { got, moves, cards: Object.assign({}, ...got.map((g) => g.cards)) }; })());   // (made once, by the first test that asks: a probe that dies fails its tests and never the whole suite)
const PHONES = { 402: 812, 440: 894, 390: 763, 375: 647, 360: 740, 320: 568 }, WIDE = { 1280: 800, 820: 1180, 812: 375 };
const DARK = { line: "0px", corner: "38px", shadow: "none", dim: "rgba(0, 0, 0, 0.48)", strip: "rgb(0, 0, 0)" }, LIGHT = { ...DARK, dim: "rgba(0, 0, 0, 0.2)", strip: "rgb(196, 196, 196)" };   // the strip in light: his page's #f5f5f5 under the same 20%
const MID = { corner: "34px", shadow: "soft" };   // the question in the middle: its own corner and its fine edge
const look = (s) => ({ line: s.line, corner: s.corner, shadow: s.shadow, dim: s.dim, strip: s.strip });
const each = async (fn) => { const { got, cards } = await run(); assert.deepStrictEqual(got.flatMap((g) => g.errors || []), [], "no error on the page"); assert.deepStrictEqual(Object.keys(cards).sort(), CARDS.map((c) => c.name).sort(), "every card measured"); for (const [n, c] of Object.entries(cards)) { assert.ok(!c.error && c.opened, n + " opened: " + c.error); fn(n, c, c.kind === "low"); } };

test("on a phone every card stands at Apple's height, from the page's very top to its foot, however little is in it; a low card stays as tall as its words, and the question in the middle of the screen is Apple's alert, 320 wide", async () => {
  await each((n, c, low) => {
    if (c.mid) { for (const [w, h] of Object.entries(PHONES)) { const s = c.dark[w]; assert.ok(s.w === Math.min(320, w - 32) && Math.abs(s.top - s.foot) < 0.2 && s.h < h - 60, n + " at " + w + ": 320 wide, in the middle of the screen, only as tall as its words, " + JSON.stringify(s)); } return; }
    for (const [w, h] of Object.entries(PHONES)) { const s = c.dark[w]; assert.deepStrictEqual([s.w, s.foot], [+w, 0], n + " at " + w + ": the phone's width, down to its foot"); if (low) assert.ok(n === "finish-superset" ? s.top >= 0 && Math.abs(s.h - Math.min(h, c.dark[402].h)) < 40 : s.top >= 60 && s.h < h - 60, n + " at " + w + ": only as tall as its words, " + JSON.stringify(s)); else assert.deepStrictEqual([s.top, s.h], [0, h], n + " at " + w + ": as high as Apple's"); }
    if (low) assert.ok(c.light[402].top >= (n === "finish-superset" ? 170 : 300), n + ": " + c.light[402].top); else assert.deepStrictEqual([c.light[402].top, c.light[402].h], [0, 812], n + ", light");
  });
});

test("the cross is one and the same on every card, dark and light, on a phone and on a computer: the goal card's had the page's darker grey, all but gone on the card's own", async () => {
  const { cards } = await run(), note = cards.note; assert.deepStrictEqual([note.dark[402].x[0], note.light[402].x[0]], ["rgb(58, 58, 60)", "rgb(248, 248, 248)"], "Apple's glass on a sheet, as measured");
  await each((n, c) => { for (const [k, w] of [["dark", 402], ["light", 402], ["dark", 1280], ["light", 1280]]) assert.deepStrictEqual(c[k][w].x, c.mid ? null : note[k][w].x, n + ", " + k + " at " + w); });
});

test("where a browser draws the page under the clock too, a card starts right under the clock's strip, never behind it", async () => {
  await each((n, c, low) => { if (c.mid) { assert.ok(c.under.top > 47 + 16 && Math.abs(c.under.top - 47 - (c.under.foot - 34)) < 0.2, n + ": in the middle of what the clock and the home bar leave, " + JSON.stringify(c.under)); return; } if (low) assert.ok(c.under.top > 47, n); else assert.strictEqual(c.under.top, 47, n); assert.strictEqual(c.under.foot, 0, n + ": down to the screen's foot"); });
});

test("Apple's look on every card of a phone: corners of 38 (34 on the question in the middle, which has its fine edge too), no line along the top, no shadow, the page behind as dark as Apple's, the strip under the clock as dark as the page while a card is up and its own colour again after", async () => {
  await each((n, c) => { for (const w of Object.keys(PHONES)) assert.deepStrictEqual(look(c.dark[w]), c.mid ? { ...DARK, ...MID } : DARK, n + " at " + w + ", dark"); assert.deepStrictEqual(look(c.light[402]), c.mid ? { ...LIGHT, ...MID } : LIGHT, n + ", light"); assert.deepStrictEqual([c.after.mark, c.after.strip], [false, "rgb(0, 0, 0)"], n + ": gone, nothing left on the strip"); });
  await each((n, c) => { if (!c.mid && c.id !== "hq-ask") assert.deepStrictEqual([c.dark[402].bg, c.light[402].bg], ["rgb(28, 28, 30)", "rgb(245, 245, 245)"], n + ": the cards' own colour, Apple's #1c1c1e in dark, the low ones' too (they were #2c2c2e and white)"); });
});

test("the main button of a card that has one at its foot stands there on every phone, 16 points up (20 on Workouts a Week), as Apple's Done, however little is in the card; one longer than its phone has it after its last row (check round 1: it could rise to the words and no test saw it)", async () => {
  const FOOT = { preview: 16, "preview-client": 16, starts: 16, ends: 16, "copy-days": 16, alternatives: 16, report: 16, goal: 20, "goal-coach": 20 }, BAR = ["note", "note-client", "package", "new-client", "away", "folder"], BOX = ["instructions", "text", "text-client"], NONE = ["inbox", "move", "move-client", "copy-who"];   // (in its bar; right under its box, so it stays put as the keys come and go; none)
  await each((n, c, low) => {
    if (low || c.mid || c.id === "hq-ask") return; assert.strictEqual([n in FOOT, BAR.includes(n), BOX.includes(n), NONE.includes(n)].filter(Boolean).length, 1, n + ": a new card says here where its main button stands");
    for (const w of Object.keys(PHONES)) { const b = c.dark[w].btn; if (NONE.includes(n)) assert.strictEqual(b, null, n); else if (BAR.includes(n)) assert.strictEqual(b[0], 16, n + " at " + w + ": in its bar"); else if (BOX.includes(n)) assert.ok(b[0] > 200 && b[1] > 100, n + " at " + w + ": under its box, " + b); else assert.ok(b[1] === FOOT[n] || (b[1] < FOOT[n] && w < 400), n + " at " + w + ": at its foot (or, its card longer than a small phone, further down), " + b); }
    if (n in FOOT) assert.strictEqual(c.dark[402].btn[1], FOOT[n], n + ": at its foot on his iPhone");
  });
});

test("in light the browser's own bar over a card (theme-color: Android's status bar, an iPhone's before iOS 26) is as dark as the page behind it on a phone, else the card, of the very same colour, would run up into it; the page's own colour again once the card has gone, and on a computer all along (check round 1)", async () => {
  await each((n, c) => { assert.deepStrictEqual([c.light[402].bar, c.after.bar, c.dark[402].bar], ["#c4c4c4", "#f5f5f5", "#000000"], n); for (const w of Object.keys(WIDE)) assert.strictEqual(c.light[w].bar, "#f5f5f5", n + " at " + w); });
});

test("two quick presses on the dim beside the preview, on a computer, do what one does: the second one opened the workout's note on the page behind (check round 1; its cross and every other card's: every-card.test.js)", async () => {
  const { moves } = await run(); assert.deepStrictEqual(moves.pairs, { dim: { 1: "client/c1 workouts  ", 2: "client/c1 workouts  " } });
});

test("news waiting: the tray's red number never shows beside the Inbox's or New Client's round corner, where it stands (check round 1: a piece of it, its digit cut through), and goes only once the card is over it, 0.24 s into its way up; it is back from the moment the card is let go, and on a computer it is there all along", async () => {
  const { moves } = await run();
  for (const n of ["inbox", "new-client"]) { assert.deepStrictEqual(moves.badge[402][n], [["1", true, "1"], [true, "0", "0.24s"], ["false,false,0", "true,false,1", "false,true,1"], "1"], n + " on his iPhone: before, up, from the lift down, after"); assert.deepStrictEqual(moves.badge[1280][n], [["1", true, "1"], [true, "1", "0s"], "1"], n + " on his Mac"); }
});

test("a row pressed on one of these cards takes the page's own grey, as New Client's rows and Apple's in a card (44,44,46 to 58,58,60 in dark, asked of iOS 27.2 itself, 28 Dec 2026); a wider window's lighter lists keep v399's, which stands off them; Finish early's list with them since 30 Dec 2026, its card in the same colours", async () => {
  const { moves } = await run(), PAGE = { dark: "rgb(58, 58, 60)", light: "rgb(209, 209, 214)" }, GREY = { dark: "rgb(87, 87, 89)", light: "rgb(209, 209, 214)" }, LIST = { dark: "rgb(44, 44, 46)", light: "rgb(255, 255, 255)" };
  assert.deepStrictEqual(Object.keys(moves.press), ["copy-who", "alternatives", "report", "copy-days", "finish-early"]);
  for (const [n, r] of Object.entries(moves.press)) for (const k of ["dark", "light"]) {
    const phone = r[k + " 402"], wide = r[k + " 1280"]; assert.ok(phone && wide, n + ": its list"); assert.deepStrictEqual([phone[1], wide[1]], [PAGE[k], PAGE[k]], n + ", " + k + ": the page's");
    assert.deepStrictEqual([phone[0], phone[2]], [PAGE[k], LIST[k]], n + ", " + k + ": pressed, and at rest"); assert.strictEqual(wide[0], GREY[k], n + ", " + k + ", a computer");
  }
});

test("every card opens where it opens, however far it was scrolled when it was closed: a small phone at a very large Text Size, where most of them scroll (check round 1: Workouts a Week, Skip and Finish early came up scrolled, the way out off the screen)", async () => {
  const { moves } = await run(); assert.deepStrictEqual(Object.keys(moves.tops).sort(), [...CARDS.map((c) => c.name), "a long question"].sort(), "each card");
  for (const [n, [first, end, again]] of Object.entries(moves.tops)) assert.strictEqual(again, first, n + ": opened at " + first + ", scrolled to " + end + ", opened again at " + again);
  assert.ok(Object.values(moves.tops).filter(([first, end]) => end > first + 20).length >= 12, "most of them scroll there: " + JSON.stringify(moves.tops));
  const [first, end, again] = moves.tops["a long question"]; assert.ok(first === 0 && end > 60 && again === 0, "a question longer than its phone, scrolled to its Cancel, asked again: its title in sight (check round 2; it opened where it was left): " + [first, end, again]);
});

test("nothing changed on a computer, an iPad or a phone on its side: a card 520 wide, 24 points or more from the top, its old corners, line, shadow and dim, the strip left alone (the question in the middle, 29 Dec 2026: the same card as on a phone)", async () => {
  const OLD = { line: "1px", corner: "26px", shadow: "soft", dim: "rgba(0, 0, 0, 0.45)" };
  await each((n, c) => {
    if (c.id === "hq-ask") return;                                    // (the health question's card has had Apple's measures in every window since v316)
    if (c.mid) { for (const w of Object.keys(WIDE)) { const s = c.light[w]; assert.deepStrictEqual({ ...look(s), w: s.w, mid: Math.abs(s.top - s.foot) < 0.2 }, { ...LIGHT, ...MID, strip: "rgb(245, 245, 245)", w: 320, mid: true }, n + " at " + w + ": the same alert in every window"); } assert.deepStrictEqual(look(c.dark[1280]), { ...DARK, ...MID }, n + " on a Mac, dark"); return; }
    const tall = ["pvSheet", "inboxSheet", "postSheet", "pkSheet", "ncSheet", "awSheet"].includes(c.id);
    for (const [w, h] of Object.entries(WIDE)) { const s = c.light[w]; assert.deepStrictEqual({ ...look(s), foot: s.foot, w: s.w }, { ...OLD, strip: "rgb(245, 245, 245)", foot: 0, w: 520 }, n + " at " + w); if (tall) assert.strictEqual(s.top, 24, n + " at " + w); else assert.ok(s.top >= 24 && s.h <= h - 24, n + " at " + w + ": as tall as its words, " + s.top); }
    assert.deepStrictEqual(look(c.dark[1280]), { ...OLD, strip: "rgb(0, 0, 0)" }, n + " on a Mac, dark");
  });
});

test("none left out, nor any made later: every card of the page has a cross at its top, and is one of the tall ones; as tall as their words only the three the owner wants so (30 Dec 2026, \"Card stays low .. it think it's better\"), a new one never by itself", async () => {
  const { moves } = await run(), LOW = ["askSheet", "earlySheet", "skipSheet"];
  assert.ok(moves.markup.length >= 16, "the page's cards: " + moves.markup.length); assert.deepStrictEqual(moves.markup.filter((m) => !m.cross).map((m) => m.id), [], "a card with no cross");
  for (const m of moves.markup) assert.deepStrictEqual([/(^| )(tall|pv-sheet|ib-sheet|post-sheet)( |$)/.test(m.sheet), /(^| )low( |$)/.test(m.sheet)], LOW.includes(m.id) ? [false, true] : [true, false], m.id + ": " + m.sheet);
  assert.deepStrictEqual(moves.markup.map((m) => m.id).sort(), [...new Set(CARDS.filter((c) => c.id !== "hq-ask").map((c) => c.id))].sort(), "and each is among those measured here"); assert.deepStrictEqual([...new Set(CARDS.filter((c) => c.kind === "low").map((c) => c.id))].sort(), LOW);
});

test("the bar at the top of a card that scrolls, the workout preview's own: nothing at rest, whole by 10 points, 70 tall, the words blurred under it, its cross and title where they were", async () => {
  const { moves } = await run();
  for (const n of ["copy-who", "starts"]) for (const [y, veil] of [[0, 0], [5, 0.5], [10, 1], [60, 1]]) assert.deepStrictEqual(moves[n][y], { at: y, veil, tall: "70px", blur: "blur(6px)", x: [16, 16] }, n + ", " + y + " points down");
});

test("the whole bar is the bar's under a finger, its 70 points and not the cross and the title alone, as on the preview: with a list scrolled under it nothing hidden there is pressed, and at rest nothing to press lies under it (check round 2: a tap a little above the cross picked the name under the bar: a template went into a folder, or a workout's copy to a client, with no word)", async () => {
  const { moves } = await run(), names = CARDS.filter((c) => !c.mid && ["datePick", "pickSheet", "altSheet", "noteSheet", "textSheet", "repSheet", "skipSheet", "earlySheet", "askSheet"].includes(c.id)).map((c) => c.name); assert.deepStrictEqual(Object.keys(moves.bar), names, "each card with this bar");
  const MONTH = ["sheet tall", "cal-head", "cal-right", "dpPrev", "dpNext", "dpToday"], days = new Set(CARDS.filter((c) => c.id === "datePick").map((c) => c.name));   // the days at rest, nothing under their bar: the month's row, right below it, keeps the top of its catch (check round 3; every-card.test.js presses it)
  for (const [n, r] of Object.entries(moves.bar)) for (const w of [320, 402]) { assert.deepStrictEqual(Object.keys(r[w].through).filter((k) => r[w].moved || !days.has(n) || !MONTH.includes(k)), [], n + " at " + w + ", " + r[w].moved + " points down: pressed through its bar"); assert.deepStrictEqual(r[w].under || [], [], n + " at " + w + ": under its bar at rest"); }
  assert.ok(Object.values(moves.bar).filter((r) => r[320].moved >= 30).length >= 6, "most of them scroll on the small phone: " + JSON.stringify(moves.bar)); for (const n of ["copy-who", "folder"]) assert.strictEqual(moves.bar[n][402].moved, 60, n);
  assert.deepStrictEqual(moves.onBar, { "above the cross": ["pickSheet", 200], "under the title": ["pickSheet", 200], "pulled from above the title": ["", 0] }, "Copy workout to, scrolled, under a real finger");
});

test("a card let go on its way down: the strip under the clock is the page's own colour again from that moment, not once the card has gone, and the next card darkens it as the first did; the health question's too, a card made on the spot (check round 1: its strip came back a tenth of a second late)", async () => {
  const { moves } = await run();
  const up = { up: true, off: false, gone: false, strip: "rgb(196, 196, 196)" }, going = { up: false, off: true, gone: false, strip: "rgb(245, 245, 245)" }, gone = { up: false, off: false, gone: true, strip: "rgb(245, 245, 245)" };
  for (const n of ["move", "preview", "health"]) { assert.ok(moves[n].mid.up && moves[n].mid.top > 300, n + ": still a card's while the finger holds it"); assert.deepStrictEqual(moves[n].seen, [up, going, gone], n); assert.strictEqual(moves[n].again, true, n + ": opened again"); }
});

test("a card over a card, as Apple's (iOS 27.2's own sheets, measured natively): one as high stands 10 points lower and the card under it draws in to 16 points from each side, its top where it was, so its edge shows above the second (28 Dec 2026, his \"Build it exactly like Apple on every card\": the second one covered it whole); under a small sheet (Skip) it stays as wide; under either it is Apple's shade darker (12%, in the dark 29%), both given back as the second is pulled down and whole again once it springs back; the page behind two cards is no darker than behind one (204 of 255 both times), its corners beside them as the strip above; on a computer none of it. Under the question in the middle of the screen (29 Dec 2026) it stands as it was, the question's own dim over it, the page and the strip, and no finger pulls the question", async () => {
  const { moves } = await run(), GREY = ["rgb(196, 196, 196)"], over = { "the days over the preview": "datePick", "Skip over the preview": "skipSheet", "a question over the preview": "askSheet", "the days over Time Away": "datePick", "the parents over New Client": "pickSheet", "a question over the note": "askSheet" };
  assert.deepStrictEqual(Object.keys(moves.over), Object.keys(over)); const TWICE = ["rgb(157, 157, 157)"], flat = [1, 1, 0, 0, "rgba(0, 0, 0, 0.2)"];   // (TWICE: the page's #f5f5f5 under both dims, 245 to 196 to 157)
  for (const [n, o] of Object.entries(moves.over)) {
    if (over[n] === "askSheet") {
      const { shade, ...rest } = o; assert.deepStrictEqual(rest, { opened: [true, true], one: GREY, two: TWICE, mark: "", pulled: [false, TWICE], wide: ["none", "none", "none"], back: ["true,false,", GREY], none: [true, ["rgb(245, 245, 245)"]], under: [["rgb(245, 245, 245)", ...GREY, ...TWICE], ["rgb(28, 28, 30)", "rgb(15, 15, 16)", "rgb(0, 0, 0)"]] }, n);
      assert.deepStrictEqual([shade[0].filter((v, k) => k !== 4), shade[1], shade[2]], [flat, false, shade[0]], n + ": the first card's light, width and place, the question's own dim; no finger moves it"); assert.ok(shade[0][4] > 200, n + ": in the middle, " + shade[0][4]); continue;
    }
    const small = over[n] === "skipSheet", at = small ? o.shade[0][4] : 10, first = small ? [0.88, 1, 0, 0, at, "rgba(0, 0, 0, 0)"] : [0.88, 0.9204, 16, 0, 10, "rgba(0, 0, 0, 0)"]; assert.ok(!small || at > 300, n + ": as tall as its words, " + at);   // the first card's light and width, its left edge and its top; the second one's top, and no dim of its own
    assert.deepStrictEqual(o, { opened: [true, true], one: GREY, two: GREY, mark: over[n], pulled: [true, GREY], shade: [first, true, first], wide: ["none", "none", "none"], back: ["true,false,", GREY], none: [true, ["rgb(245, 245, 245)"]], ...(small ? { under: [["rgb(245, 245, 245)", "rgb(216, 216, 216)", ...GREY], ["rgb(28, 28, 30)", "rgb(20, 20, 21)", "rgb(0, 0, 0)"]] } : {}) }, n);
  }
  // a browser that draws the page under its clock (47 points of it): the page over the card is in sight there, one colour with the corners beside the card, with one card and with a question over it (check round 4: lighter pieces stood in the screen's own corners; until 28 Dec 2026 it took both cards' dims there)
  assert.deepStrictEqual(moves.clock, [true, GREY, true, TWICE, 47]);
});

test("the workouts on the days of a card (Move to, Copy, Starts, Ends, Time Away): each one's box stands off the card and its words read on it, dark and light (check round 1: on the darker card a planned one's purple box was the card's own grey, only its words left; and over the card at the same strength Skipped and Missed read at 3.5 to 1)", async () => {
  const { moves } = await run(), lum = (c) => { const f = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }, con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const look of ["daysDark", "daysLight"]) for (const [n, least] of [["plan", 15], ["done", 12], ["skip", 8], ["miss", 15], ["part", 15]]) {   // (least: how far the box is off the card, 0 to 255, v398's own on its card less a hair: 17, 14, 9, 19, 17)
    const e = moves[look][n], card = moves[look].card; assert.ok(e, look + ": a workout " + n);
    const off = Math.max(...e.box.map((v, k) => Math.abs(v - card[k]))); assert.ok(off >= least, look + ", " + n + ": its box " + e.box + " on the card's " + card); assert.ok(con(e.ink, e.box) >= 4.5, look + ", " + n + ": its words " + con(e.ink, e.box).toFixed(1) + " to 1");
  }
});
