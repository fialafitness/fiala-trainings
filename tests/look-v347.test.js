// v347 (the owner's asks of 5 Dec 2026, his iPhone, live v346): "blurred top line profile picture etc .. only happens sometime but it does happen
// ... find the cause and fix"; "our keyboard lifts the whole card up and in apples messages it only moves the conversation". The blur is iOS's own,
// drawn when it holds no pinned colour for the strip under the clock: the colour comes from #topEdge (v225-v226: a pinned box as wide as the screen,
// in the page's colour, painting nothing), and the header stays 75% wide so iOS never takes it for the strip. v347's re-reads are guarded by
// edge.test.js, which pins these two rules as text. Its check round 16 (F4): a 2- to 5-line answer in the note sheet's chat slid the newest message
// out of sight under the growing bar. Here headless Chrome lays out the real page (look-v347-probe.mjs, made-up people) on a 402-point phone with
// an iPhone's clock-strip safe area, light and dark. (What iOS reads from the strip, and the keyboard itself, only an iPhone shows.)
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...a) => JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v347-probe.mjs"), ...a], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const LOOKS = { light: run(), dark: run("dark") };
const near = (a, b, what) => assert.ok(typeof a === "number" && Math.abs(a - b) < 0.5, what + " (" + a + ", wanted " + b + ")");

test("v347: the strip under the clock takes its colour from #topEdge: a pinned box at the strip's foot, as wide as the screen and 16 tall, in the page's own colour, painting nothing over what scrolls under it; the header is 75% of the screen wide, so iOS never takes it for the strip (light and dark)", () => {
  for (const [look, P] of Object.entries(LOOKS)) {
    assert.ok(!P.error, look + ": " + P.error); const e = P.edge; assert.ok(e && !e.error, look + ": " + (e && e.error));
    assert.ok(e.box, look + ": #topEdge is on the page");
    assert.strictEqual(e.position, "fixed", look + ": pinned");
    near(e.box.x, 0, look + ": from the left edge"); near(e.box.w, e.width, look + ": as wide as the screen");
    near(e.box.y, 62, look + ": at the foot of the clock strip's 62 points");
    assert.ok(e.box.h >= 10 + 6, look + ": 16 tall, past WebKit's 10-point thin limit (" + e.box.h + ")");
    assert.strictEqual(e.color, e.page, look + ": in the page's own colour (" + e.color + " against " + e.page + ")");
    assert.ok(e.samePixels, look + ": it paints nothing: the band under it is the same with it and without it, the page scrolled " + e.scrolled);
    near(e.header.w, 0.75 * e.width, look + ": the header 75% of the screen wide");
    assert.ok(e.header.w < 0.9 * e.width, look + ": under the 90% iOS reads the strip's colour from");
  }
});

test("v347 (check round 16, F4): in the note sheet's chat at its newest, an answer growing from one line to five keeps the newest message in sight, 16 above the bar, at every line", () => {
  const P = LOOKS.light; assert.ok(!P.error, P.error); const g = P.grow; assert.ok(g && !g.error, g && g.error); assert.ok(!g.noBar, "the chat has its send bar");
  assert.deepStrictEqual(g.rows.map((r) => r.lines), [1, 2, 3, 4, 5], "one to five lines typed");
  for (let k = 1; k < g.rows.length; k++) assert.ok(g.rows[k].box > g.rows[k - 1].box, "the box grows a line at a time: " + JSON.stringify(g.rows.map((r) => r.box)));
  assert.deepStrictEqual(g.rows.map((r) => [r.gap, r.shown]), g.rows.map(() => [16, 16]), "the newest 16 above the bar and in sight at every line: " + JSON.stringify(g.rows));
});

test("v347 (check round 16, F4 and F5): on the conversation page with the keys up, a growing answer keeps the newest message in sight, the same distance above the box at every line; turned sideways the conversation takes the page's wide column, and back upright its own again", () => {
  const P = LOOKS.light; assert.ok(!P.error, P.error); const g = P.page; assert.ok(g && !g.error, g && g.error);
  assert.ok(g.own, "with the keys up the conversation scrolls on its own (as Messages)");
  assert.deepStrictEqual(g.rows.map((r) => r.lines), [1, 2, 3, 4, 5], "one to five lines typed");
  assert.ok(g.rows[4].box > g.rows[0].box + 60, "the box grew: " + JSON.stringify(g.rows.map((r) => r.box)));
  assert.ok(g.rows[0].gap > 0, "the newest above the box (" + g.rows[0].gap + ")");
  assert.deepStrictEqual(g.rows.map((r) => r.gap), g.rows.map(() => g.rows[0].gap), "the newest the same distance above the box at every line: " + JSON.stringify(g.rows));
  const t = g.turned; assert.ok(t.own && t.width === 874, "turned sideways, the keys still up");
  assert.deepStrictEqual([t.thread.x, t.thread.w], [t.page.x, t.page.w], "the conversation in the page's column (" + JSON.stringify(t.thread) + " in " + JSON.stringify(t.page) + ")");
  assert.ok(t.thread.w > 600, "the wide column, not the upright one");
  assert.deepStrictEqual([g.back.thread.x, g.back.thread.w], [g.portrait.thread.x, g.portrait.thread.w], "upright again: its own column");
});

test("v347 (check round 16, F3): with the keys up, after the view was panned and dragged back, the conversation page's answer box and the note sheet's bar sit on the keys again at once, never under them", () => {
  const P = LOOKS.light; assert.ok(!P.error, P.error); const g = P.pan; assert.ok(g && !g.error, g && g.error);
  for (const k of ["page", "sheet"]) {
    const s = g[k]; assert.ok(s && s.up, k + ": measured");
    assert.ok(s.up.y < s.down.y - 250, k + ": the keys up: it rode up with them (" + s.down.y + " to " + s.up.y + ")");
    assert.ok(s.panned.y > s.up.y, k + ": (the setup) the view panned: it moved with it");
    for (const when of ["back", "later"]) assert.deepStrictEqual([s[when].y, s[when].b], [s.up.y, s.up.b], k + ": back from the pan (" + when + "): on the keys again");
  }
});
