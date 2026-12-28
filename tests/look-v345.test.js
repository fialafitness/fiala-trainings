// v345 (the owner's ask of 5 Dec 2026, his iPhone, live v344): "in the up next for workouts if I click on see more there is a chevron at the
// bottom that collapses it. Can we keep it and also add one more to the top right corner", then "Make it without the purple circle" after the
// picture. Its check round 9: R9-1, a click put the focus on the foot's fold, so Space or Enter opened the list again; R9-2, no dimming under the
// pointer. missed.test.js reads the markup and the fold's state; its place, its tap box, the keyboard and the pointer were measured once in
// Chrome at release, never in the suite. Here headless Chrome lays out the real page (look-v345-probe.mjs, a made-up client) on a 402-point
// phone, with CDP's own key and mouse events.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v345-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const near = (a, b, tol, what) => assert.ok(typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= tol, what + " (" + a + " against " + b + ")");
const cx = (b) => b.x + b.w / 2, cy = (b) => b.y + b.h / 2;

test("v345: Up next opened has a second up chevron at its title's right, in line with the rows' chevrons and the foot's, on the title's centre line; its tap box 44 by 38 from the card's top to the first row, never over it; the title row keeps its height", () => {
  assert.ok(!P.error, P.error);
  const pl = P.place; assert.ok(pl && !pl.error, pl && pl.error);
  const f0 = pl.folded, f1 = pl.opened;
  assert.strictEqual(f0.fold, null, "folded: no chevron at the title");
  assert.ok(f0.foot && f0.foot.text === "17 more", "folded: the foot reads 17 more");
  assert.ok(f1.fold, "opened: the chevron at the title's right");
  assert.strictEqual(f1.fold.label, "Show less", "VoiceOver: Show less");
  near(f1.fold.svg.x, 358, 0.5, "the chevron's left edge"); near(f1.fold.svg.r, 372, 0.5, "its right edge");
  near(f1.fold.svg.x, f1.foot.svg.x, 0.5, "in line with the foot's fold"); near(cx(f1.fold.svg), cx(f1.row.chev), 1.5, "and with the rows' chevrons");
  near(cy(f1.fold.svg), cy(f1.h2), 1, "on the title's centre line");
  near(f1.fold.box.w, 44, 0.5, "its tap box 44 wide"); near(f1.fold.box.h, 38, 0.5, "and 38 tall");
  assert.ok(f1.fold.box.y >= f1.head.y - 0.5 && f1.fold.box.y <= f1.head.y + 2, "from the card's top (" + f1.fold.box.y + ", the card at " + f1.head.y + ")");
  near(f1.fold.box.b, f1.row.box.y, 0.5, "down to the first row, never over it");
  assert.deepStrictEqual(pl.hit, { top: "fold", under: "row" }, "a tap near its top folds; a tap just under the title opens the first workout");
  near(f1.head.h, 39, 0.5, "the title row 39 tall"); near(f1.head.h, f0.head.h, 0.1, "as tall as folded");
  near(f1.row.box.y, f0.row.box.y, 0.1, "the first row where it was folded");
});

test("v345 (check round 9, R9-1): a keyboard's Enter on the top chevron folds the list and puts the keyboard's place on the foot's \"17 more\"; a mouse's click folds it and moves the focus nowhere, so Space or Enter after it leaves the list folded", () => {
  assert.ok(!P.error, P.error);
  const e = P.enter; assert.ok(e && !e.error, e && e.error); assert.ok(!e.noFold, "opened: a chevron at the title for the keyboard");
  assert.strictEqual(e.fold, null, "Enter folded the list");
  assert.ok(e.foot && e.foot.text === "17 more" && e.foot.focused, "the place on the foot's fold, which reads 17 more");
  const c = P.click; assert.ok(c && !c.error, c && c.error); assert.ok(!c.noFold, "opened: a chevron at the title to click");
  assert.strictEqual(c.after.fold, null, "the click folded the list");
  assert.ok(c.after.foot && !c.after.foot.focused, "the foot's fold not focused by a click");
  for (const k of ["space", "enter"]) assert.deepStrictEqual([c[k].fold, c[k].foot && c[k].foot.text, c[k].rows], [null, "17 more", 3], k + " after the click: still folded");
});

test("v345 (check round 9, R9-2): the top chevron dims under the pointer (0.85), as the foot's fold does, and comes back when the pointer leaves", () => {
  assert.ok(!P.error, P.error);
  assert.ok(P.hover && !P.hover.noFold, "opened: a chevron at the title");
  assert.deepStrictEqual(P.hover, { off: "1", on: "0.85", away: "1", phone: [true, "1"], pad: [true, "0.85"], gone: [false, "1"] });   // phone: hovered there (what a finger leaves), and not dimmed (v399); pad: a cursor on a touch screen dims it as a computer's (v401), and gone, no more
});
