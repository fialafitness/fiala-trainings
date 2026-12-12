// v366: In person in the top bar's glass (his ask of 8 Dec 2026: "look at how it shows in person or not in person sessions in clients workout and lets
// see if we can redesign it to be more like apple would do it"; his picks after the pictures in .claude/mockups/session-type/, approved "as it is" on
// Bar-and-line.jpg: the top bar's own glass reaching down at the top of the workout, the icon and words left and his switch right; scrolled, just the
// bar and the purple line; on their own, no line; a Late cancel with no switch; no package, no line; the icon kept in the row; her look with her short
// line, filling as she opens the workout). The pill under the date is gone. Headless Chrome lays out the real page and plays the touches
// (inperson-bar-probe.mjs); on v365 there is no row in the bar, so every test here fails.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "inperson-bar-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop());
const SB = JSON.parse(execFileSync(process.execPath, [path.join(here, "inperson-bar-sb-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());   // a computer's window with a classic scroll bar (round 2)
const R7 = JSON.parse(execFileSync(process.execPath, [path.join(here, "inperson-bar-r7-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop());   // a redraw read from the half-built page (round 7), on a fresh page
const got = (k) => { assert.ok(!P.error, P.error); const x = P[k]; assert.ok(x && !x.error, k + ": " + JSON.stringify(x).slice(0, 400)); return x; };
const near = (a, b, d = 0.02) => Math.abs(a - b) <= d;
const LINE = { x: 16, y: 47, w: 370, h: 6, r: 386, b: 53 };   // under the bar's buttons, 3 above its foot, 16 in a side (402 points)

test("v366: his view at the top of a workout: the bar's own glass reaches 56 points further down, clear at the top as the bar is, and holds the icon and \"In person · 5 of 10\" left and his switch right, where the approved picture has them (32 points in); the pill under the date is gone", () => {
  const x = got("coach").top;
  assert.deepStrictEqual(x.bx, { x: 0, y: 56, w: 402, h: 56, r: 402, b: 112 }, "the extra glass under the 56-point bar");
  assert.strictEqual(x.frostBottom, "-57px", "the bar's frost reaches down with it (its hairline at the foot)");
  assert.strictEqual(x.frostOp, 0, "clear at the top of the page, as the bar is: the same glass");
  assert.strictEqual(x.text, "In person · Session 5 of 10");   /* (v374, the match list: "Session" in his look too, as hers) */
  assert.deepStrictEqual([x.glyph.x, x.glyph.w, x.kind, x.glyphColor], [32, 18, "person", x.brand], "the two-people icon, purple, under the back arrow");
  assert.deepStrictEqual(x.sw && [x.sw.box.x, x.sw.box.r, x.sw.box.y, x.sw.box.w, x.sw.box.h, x.sw.on, x.sw.role, x.sw.name], [307, 370, 66, 63, 28, "true", "switch", "bxText"], "the app's own switch, on, named by the words");
  assert.ok(x.bxon && x.title.y > 112, "the page starts under the row");
  assert.strictEqual(x.oldPill, false, "no pill under the date");
  assert.ok(x.line && x.line.op === 0, "the line waits under the buttons");
});

test("v366: as the page scrolls the row folds away with the page's top (fading by 60% of the fold) and the line comes in from 40%; scrolled, just the bar at its own height and the purple line, 50% for 5 of 10", () => {
  const { mid, end } = got("coach");
  assert.strictEqual(mid.bx.h, 28, "half way: half the extra glass, closing up with the page"); assert.strictEqual(mid.frostBottom, "-29px");
  assert.ok(near(mid.rowOp, 1 / 6) && near(mid.line.op, 1 / 6), "the row fading, the line coming in: " + mid.rowOp + " / " + mid.line.op);
  assert.deepStrictEqual([end.bx.h, end.frostBottom, end.rowVis, end.gone], [0, "-1px", "hidden", true], "folded: the bar its own height, nothing left to tap");
  assert.deepStrictEqual(end.line.box, LINE); assert.deepStrictEqual([end.line.op, end.line.fill], [1, 50]);
});

test("v366: on their own (his switch off) the row reads just \"In person\", the icon grey, and scrolled there is no line", () => {
  const { top, end } = got("off");
  assert.deepStrictEqual([top.text, top.sw && top.sw.on, top.off, top.glyphColor], ["In person", "false", true, top.grey]);
  assert.strictEqual(end.line, null, "no line"); assert.strictEqual(end.bx.h, 0);
});

test("v366: a Virtual package names it, with a video camera; a Late cancel reads \"Late cancel\" and its count with its own icon and no switch, the line when scrolled; no package: \"In person\" and the switch, no line", () => {
  const v = got("virtual"); assert.deepStrictEqual([v.top.text, v.top.kind, v.end.line && v.end.line.op], ["Virtual · Session 5 of 10", "virtual", 1]);
  const l = got("late"); assert.deepStrictEqual([l.top.text, l.top.kind, l.top.sw, l.end.line && l.end.line.fill], ["Late cancel · 5 of 10", "late", null, 50]   /* (v374 check round 3, C-4: a Late cancel keeps v366's approved words) */);
  const n = got("noPlan"); assert.deepStrictEqual([n.top.text, n.top.sw && n.top.sw.on, n.end.line], ["In person", "true", null]);
});

test("v366: her look (her app and his Client view): \"In person · Session 5 of 10\" with her short line (72 points, the package card's) where his switch is; scrolled, the same line in the bar", () => {
  for (const k of ["client", "preview"]) {
    const { top, end } = got(k);
    assert.deepStrictEqual([top.text, top.sw], ["In person · Session 5 of 10", null], k);
    assert.deepStrictEqual(top.mini && [top.mini.box.x, top.mini.box.r, top.mini.box.w, top.mini.box.h, top.mini.fill], [298, 370, 72, 6, 50], k + ": her line");
    assert.deepStrictEqual(end.line && [end.line.op, end.line.fill], [1, 50], k + ": scrolled");
  }
  assert.strictEqual(got("clientVirtual").top.text, "Virtual · Session 5 of 10");
});

test("v366: her look shows nothing when she trains on her own, on a Late cancel, or with nothing counted, as before: the bar its own height, the page from the bar down", () => {
  for (const k of ["clientOff", "clientLate", "clientNoPlan"]) {
    const { top, end } = got(k);
    assert.deepStrictEqual([top.bx, top.bxon, top.frostBottom, end.line], [null, false, "-1px", null], k);
  }
});

test("v366: his switch: one tap and the workout is on her own (no count, no line), another and it counts again", () => {
  const t = got("tap");
  assert.strictEqual(t.before, "In person · Session 5 of 10");
  assert.deepStrictEqual(t.afterOff, { inPerson: false, text: "In person", sw: "false", line: false, off: true });
  assert.deepStrictEqual(t.afterOn, { inPerson: true, text: "In person · Session 5 of 10", sw: "true", line: true });
});

test("v366: a failed save's banner at the top of the workout sits under the row, never behind it", () => {
  const b = got("banner"); assert.ok(b.banner && b.bx && b.banner.y >= b.bx.b, JSON.stringify(b));
});

test("v366: no row on a template, nor in Reorder (its bar is Done alone); it comes back when Reorder is done", () => {
  assert.deepStrictEqual(got("template"), { bx: false, bxon: false });
  assert.deepStrictEqual(got("reorder"), { on: { bx: false, bxon: false, line: false }, after: { bx: true, bxon: true } });
});

test("v366: her line fills from the left as she opens the workout from her page (her package card's motion), and is at its length at once on Back and with Reduce Motion", () => {
  const f = got("fill");
  assert.ok(f.early >= 0 && f.early < 45, "filling as it opens: " + f.early); assert.strictEqual(f.late, 50); assert.strictEqual(f.back, 50, "Back never replays it");
  assert.deepStrictEqual(got("fillCalm"), { early: 50, late: 50, back: 50 });
});

test("v366: at the largest Text Size (1.5x) on a 320-point phone the glass reaches 68 points, and the words end in \"…\" before his switch or her line (down to 40) reach them", () => {
  const b = got("big");
  for (const k of ["coach", "client", "late"]) { const x = b[k].top; assert.deepStrictEqual([x.bx.h, x.row.h, x.row.x, x.row.r], [68, 56, 32, 288], k); assert.deepStrictEqual(b[k].end.line && b[k].end.line.box, { x: 16, y: 47, w: 288, h: 6, r: 304, b: 53 }, k + ": the line"); }
  const c = b.coach.top; assert.ok(c.textBox.r <= c.sw.box.x - 12 + 0.5, "his words end 12 before the switch");
  const h = b.client.top; assert.ok(h.textBox.r <= h.mini.box.x - 12 + 0.5 && h.mini.box.w >= 40 && h.mini.box.r <= 288.5, "hers before her line: " + JSON.stringify([h.textBox, h.mini.box]));
  assert.ok(b.late.top.textBox.r <= 288.5, "a Late cancel's words inside the row");
});

test("v366: dark mode lays out the same", () => {
  const d = got("dark");
  assert.deepStrictEqual([d.top.bx.h, d.top.text, d.top.sw && d.top.sw.box.r], [56, "In person · Session 5 of 10", 370]); assert.deepStrictEqual(d.end.line.box, LINE);
});

test("v366: the swipe back from the workout: its row goes with the page (the same slide), the glass under it easing back as the finger moves; the client's page lands with none", () => {
  const s = got("swipeOut");
  assert.ok(s.held.under && s.held.bxT && s.held.bxT === s.held.mainT, "with the page: " + JSON.stringify(s.held));
  const f = Number(s.held.bxf); assert.ok(f > 0 && f < 1, "the glass easing back: " + s.held.bxf);
  assert.deepStrictEqual([s.landed.view, s.landed.bx, s.landed.line, s.landed.bxT, s.landed.frostBottom], ["client", false, false, "", "-1px"]);
});

test("v366: the swipe back to the workout (from her Health & safety, opened from its note): the workout's picture carries its row where it was, with no second id on the page, and it lands with the row", () => {
  const s = got("swipeIn");
  assert.deepStrictEqual(s.sub, { bx: false, page: "training", safety: true }, "no row over Health & safety");
  assert.deepStrictEqual([s.held.copy, s.held.pos, s.held.top, s.held.h, s.held.ids, s.held.text, s.held.underGlass], [true, "absolute", "56px", "56px", 0, "In person \u00b7 Session 5 of 10", false], "it rides in the header, above the glass (check round 1, B1: in the picture under the header the glass veiled it): " + JSON.stringify(s.held));
  assert.strictEqual(s.left, 0, "nothing of the slide left in the header");
  const f = Number(s.held.bxf); assert.ok(f > 0 && f < 1, "the glass reaching down as it comes: " + s.held.bxf);
  assert.deepStrictEqual([s.landed.training, s.landed.text, s.landed.bx && s.landed.bx.h, s.landed.frostBottom], [true, "In person · Session 5 of 10", 56, "-57px"]);
});

test("v366, check round 1 (F2): back from a conversation to a workout that stopped counting meanwhile, her look lands with no row and the bar's glass at its own height, there and on her page", () => {
  const r = got("r1f2");
  assert.deepStrictEqual([r.landed.view, r.landed.training, r.landed.bx, r.landed.bxf, r.landed.bottom], ["training", true, false, "0", "-1px"], JSON.stringify(r.landed));
  assert.deepStrictEqual([r.herPage.view, r.herPage.bxf, r.herPage.bottom], ["client", "0", "-1px"]);
});

test("v366, check round 1 (B3): the Text Size changed while the workout is scrolled: the fold is read again at the new size at once (it waited for the next scroll)", () => {
  const r = got("textSize");
  assert.deepStrictEqual([r.big, r.root, r.after], ["0.735", "", "0.893"], JSON.stringify(r));   // 50 of 68 at 1.5x, then 50 of 56
});

test("v366, check round 2 (R2-1): with a classic scroll bar (a Mac set to show them always), the row coming in with the workout during the swipe back keeps its place beside its page, and lands with no jump", () => {
  assert.ok(!SB.error, SB.error); const x = SB.sb; assert.ok(x && !x.error, JSON.stringify(x));
  assert.ok(x.live.sb > 0 && x.held.inSlide, "a scroll bar, and the row in the slide: " + JSON.stringify(x));
  assert.ok(Math.abs((x.held.row - x.held.title) - (x.live.row - x.live.title)) <= 0.5, "beside its page as on the live page: " + JSON.stringify(x));
  assert.strictEqual(x.landed.row, x.live.row, "landed where it was");
});

test("v366, check round 2 (R2-3): folded past half its strength his switch takes no tap (a finger meant for the bar turned In person off); less folded, it still does", () => {
  const r = got("faded");
  assert.deepStrictEqual([r.y25.pe, r.y25.inPerson], ["none", true], "a quarter strength: no tap: " + JSON.stringify(r.y25));
  assert.deepStrictEqual([r.y10.pe, r.y10.inPerson], ["auto", false], "most of its strength: the tap turns it off: " + JSON.stringify(r.y10));
});

// (check rounds 2 to 6) a short workout: it folds over the scroll it has, so at its end the row has folded away whole; one that scrolls less than the
// bar's own fade (12) never folds; the app never moves the page (rounds 2 to 5 added room at the foot and put the page back, and the browser's own cut
// of the scroll beat it, round after round, more so in WebKit: round 6)
const foldOf = (y, max) => { const d = max >= 62 ? 56 : max >= 12 ? Math.max(6, max - 6) : 0; return d > 0 ? String(Math.round(Math.min(1, Math.max(0, y / d)) * 1000) / 1000) : "0"; };
const atEndFolded = (o, what) => { assert.ok(o && !o.none, what + ": " + JSON.stringify(o)); assert.ok(o.max - o.y <= 6, what + ": at its end (or within the 6 points a settling card takes): " + JSON.stringify(o)); assert.strictEqual(o.bxp, o.max >= 12 ? "1" : "0", what + ": folded away whole at its end: " + JSON.stringify(o)); assert.strictEqual(o.bxp, foldOf(o.y, o.max), what + ": the rule"); };

test("v366, check rounds 2 to 6: a short workout (two exercises in her app) folds over the scroll it has, so at its end the row has folded away whole; one that fits the screen never scrolls; it never gains blank room at its foot", () => {
  const r = got("short");
  assert.deepStrictEqual(r.n1, { max: 0, bxp: "0", gone: false }, "one exercise: it fits, nothing to scroll");
  assert.ok(r.n2.max > 0 && r.n2.max < 56, "two: a short page, as it is: " + JSON.stringify(r.n2)); atEndFolded({ ...r.n2, y: r.n2.max }, "two");
});

test("v366, check rounds 3 to 6: a short workout that shrinks under her ends folded at its end, however it shrinks: Back after a sync took an exercise off, a failed save's banner going away, her last set completed, her Instructions folded", () => {
  atEndFolded(got("backShrunk").soon, "Back"); atEndFolded(got("bannerRoom"), "the banner"); atEndFolded(got("lastSet"), "the last set"); atEndFolded(got("instr"), "the Instructions");
});

test("v366, check rounds 5 and 6: the app never moves the page: her Instructions folded while it is part folded leave it where the browser puts it (never further), its fold read from there; her short workout opened forward stays at its top", () => {
  const a = got("partFolded"); assert.ok(!a.none && a.y <= a.before, JSON.stringify(a)); assert.strictEqual(a.bxp, foldOf(a.y, a.max), "the fold as the page now is: " + JSON.stringify(a));
  const b = got("openTop"); for (const [h, v] of Object.entries(b)) assert.strictEqual(v, "0|0", h + ": at its top, the row whole");
});

test("v366, check round 6 (R6-2, R6-4): a finished short workout's last card folded again with its chevron at the end (a real tap), and \"Also today\" taken away by a sync at the end of a short workout: each rests at its end, folded away whole", () => {
  const c = got("cardFold"); atEndFolded(c.after, "the card folded again");
  const k = got("syncPill"); assert.strictEqual(k.pill, true, "the pill was there"); atEndFolded(k.after, "Also today gone");
});

test("v366, check round 7 (R7-1, R7-2): a sync redraw at the end of her short workout (a scroll event at once, as WebKit sends one from the half-built page), short names and one that wraps: at rest the fold matches the page as finished", () => {
  assert.ok(!R7.error, R7.error); const r = R7; assert.ok(Object.keys(r).filter((k) => k !== "release").length === 8, JSON.stringify(r));
  for (const [k, o] of Object.entries(r)) if (k !== "release") assert.strictEqual(o.bxp, foldOf(o.y, o.max), k + ": the fold as the page is at rest: " + JSON.stringify(o));
});

