// v310 (his ask, 16 Nov 2026: "I want the stats and graphics look more like Apple ones", then "Build it" after the pictures): Progress's tiles
// drawn as Apple Health's pinned card, measured on the iOS 27.2 simulator (16 in, 26 corners, the title 15 semibold in fern with the dumbbell,
// the number 28, its unit 15 in #8a8a8e, the month bars 8 wide with 2.3 corners, the latest in fern). And the reviews' Text Size fixes: v310's
// (a tile ran off the screen) and v311's (Attendance's skip reasons left the card, at 375 points). Only their markup and some CSS rules were
// pinned as text; nothing measured them. Here headless Chrome lays out the real tab (look-v310-probe.mjs, a made-up client).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v310-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const near = (a, b, d = 0.5) => Math.abs(a - b) <= d;

test("v310: This month and Total are two equal tiles 16 in from each side and 10 apart, with Health's 26-point corners; each title 15 semibold in fern with the dumbbell; the number 28 and its unit 15 in Health's grey", () => {
  assert.ok(!P.error, P.error);
  const n = P.normal, t = n && n.tiles; assert.ok(t && t.length === 2, "two tiles");
  assert.deepStrictEqual(t.map((x) => x.id), ["pgMonth", "pgTotal"]);
  assert.ok(near(t[0].box.x, 16) && near(t[1].box.r, n.vw - 16), "16 in from each side");
  assert.ok(near(t[1].box.x - t[0].box.r, 10) && near(t[0].box.w, t[1].box.w), "10 apart, equal");
  for (const x of t) {
    assert.strictEqual(x.radius, "26px", x.id + ": 26-point corners");
    assert.deepStrictEqual([x.title.size, x.title.weight, x.title.color, x.title.icon], ["15px", "600", n.fern, true], x.id + ": its title");
    assert.strictEqual(x.num.size, "28px", x.id + ": the number at 28");
    assert.deepStrictEqual([x.unit.size, x.unit.color], ["15px", n.grey], x.id + ": its unit at 15 in grey");
    assert.strictEqual(n.grey, "rgb(138, 138, 142)", "Health's grey, #8a8a8e");
  }
});

test("v310: Total's small chart: a bar a month, 8 wide with 2.3-point corners, in Health's bar grey, this month's in fern; This month's: a thin bar a day trained, today's in fern", () => {
  assert.ok(!P.error, P.error);
  const [month, total] = P.normal.tiles;
  assert.ok(total.bars.length >= 2, "a bar a month");
  for (const b of total.bars) { assert.ok(near(b.box.w, 8), "8 wide (" + b.box.w + ")"); assert.strictEqual(b.radius, "2.3px"); assert.strictEqual(b.bg, b.now ? P.normal.fern : P.normal.barGrey); }
  assert.strictEqual(total.bars.filter((b) => b.now).length, 1, "this month's in fern");
  assert.ok(month.days && month.bars.length === 1 + Math.floor((new Date().getDate() + 1) / 3) && month.bars.every((b) => b.box.w < 4), "This month: thin bars, one a day trained (the probe's: today, yesterday, then every third day back; on the 1st today's alone): " + month.bars.length);
  assert.strictEqual(month.bars.filter((b) => b.now).length, 1, "today's in fern");
  const bottoms = total.bars.map((b) => b.box.b); assert.ok(Math.max(...bottoms) - Math.min(...bottoms) < 0.5, "the bars stand on one line");
});

test("v310 (the review): at iOS's larger Text Sizes on a 375-point phone the two tiles stay equal and on the screen, 16 in from each side (a bigger Text Size pushed Total off it)", () => {
  assert.ok(!P.error, P.error);
  for (const k of ["text23", "text28"]) {
    const x = P[k]; assert.ok(x && x.vw === 375, k + ": on a 375-point phone");
    const [a, b] = x.tiles; assert.ok(a && b, k + ": two tiles");
    assert.ok(near(a.box.x, 16) && near(b.box.r, 375 - 16), k + ": 16 in from each side (" + a.box.x + ", " + b.box.r + ")");
    assert.ok(near(a.box.w, b.box.w), k + ": equal (" + a.box.w + ", " + b.box.w + ")");
  }
});

test("v311 (the review): at iOS's larger Text Sizes on a 375-point phone, Attendance's skip reasons wrap inside its card, and no words of Progress's cards leave their card or are cut", () => {
  assert.ok(!P.error, P.error);
  for (const k of ["normal", "text23", "text28"]) {
    const x = P[k], why = x.words.find((w) => /^skipped · /.test(w.text));
    assert.ok(why, k + ": Attendance names the skip reasons");
    assert.deepStrictEqual(x.words.filter((w) => w.cut || !w.inside), [], k + ": every count's words and every bar's words inside, uncut");
    assert.deepStrictEqual(x.cards.filter((c) => c.over.length).map((c) => c.id + ": " + c.over.join(", ")), [], k + ": nothing runs out of a card");
  }
});
