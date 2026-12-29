// His yes of 28 Dec 2026 to a picture (Big-text-buttons.png, "Yes I want that fix"): looking back at a set done, the card's foot has two buttons, "Mark not
// done" and "Back to set 13". At a larger Text Size, and on the smallest phone, the words ran up to and over both ends of their buttons. Now, where the
// words of either would come within 4 points of its ends, the two stand one above the other, each the whole row wide: Back to set N, the purple one, on
// top, Mark not done under it. At the usual size, from the 360-point phones up and on the Mac, both are where they were on v398, to the point.
// two-buttons-probe.mjs, in a process of its own: every phone width and Text Size, both views; then a finger on both, side by side and stacked.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
let got; const run = () => (got ||= JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "two-buttons-probe.mjs")], { encoding: "utf8", timeout: 150000, maxBuffer: 1 << 26 }).trim().split("\n").pop()));   // (run once, by the first test that asks: a probe that dies fails its tests and never the whole suite)
const at = (s) => (s.client ? "client" : "coach") + ", " + s.w + " wide, letters at " + s.root + ", " + s.m.back.words, near = (a, b, by = 0.6) => Math.abs(a - b) <= by;
const stacked = (m) => m.back.box.b <= m.undo.box.y + 0.5;

test("the words of both buttons stay inside them, 4 points or more from each end, in one line, at every phone width and Text Size, in both views (they ran over the ends)", () => {
  const r = run();
  assert.strictEqual(r.sizes.length, 88); for (const s of r.sizes) { const m = s.m; assert.ok(m, at(s)); for (const b of [m.undo, m.back]) assert.ok(b.left >= 3.9 && b.right >= 3.9 && b.lines === 1 && b.hit, at(s) + ": " + JSON.stringify(b)); assert.ok(!m.wide, at(s) + ": the page no wider than the phone"); }
  assert.deepStrictEqual([...new Set(r.sizes.map((s) => s.m.back.words))].sort(), ["Back to set 13", "Back to set 3"]);
});

test("at the usual Text Size, from the 360-point phones up and on the Mac, the two stand side by side as they always did: two equal halves, 8 points apart", () => {
  const r = run();
  const usual = r.sizes.filter((s) => s.root === 16 && s.w >= 360); assert.strictEqual(usual.length, 24);
  for (const s of usual) { const { pair, undo, back } = s.m, half = (pair.w - 8) / 2; assert.ok(near(undo.box.x, pair.x) && near(undo.box.w, half) && near(back.box.x, undo.box.r + 8) && near(back.box.w, half) && near(back.box.r, pair.r) && undo.box.y === back.box.y && undo.box.h === back.box.h && near(pair.h, undo.box.h), at(s) + ": " + JSON.stringify([pair, undo.box, back.box])); }
});

test("one above the other only where the words need it: Back to set N on top, Mark not done 8 points under it, each the whole row wide", () => {
  const r = run();
  let both = [0, 0];
  for (const s of r.sizes) {
    const { pair, undo, back } = s.m, half = (pair.w - 8) / 2, need = Math.max(undo.w, back.w) + 8; both[stacked(s.m) ? 1 : 0]++;
    if (stacked(s.m)) { assert.ok(need > half - 1.5, at(s) + ": stacked though the words fit, " + need + " in " + half); assert.ok(near(back.box.y, pair.y) && near(undo.box.y, back.box.b + 8) && near(undo.box.b, pair.b), at(s) + ": Back on top, 8 apart, " + JSON.stringify([pair, undo.box, back.box])); for (const b of [undo, back]) assert.ok(near(b.box.x, pair.x) && near(b.box.w, pair.w), at(s) + ": the whole row"); }
    else assert.ok(need <= half + 1.5 && near(undo.box.w, back.box.w, 2.1), at(s) + ": side by side, two halves, " + JSON.stringify([undo.box, back.box]));
    assert.ok(undo.box.h >= 43.9 && back.box.h >= 43.9, at(s) + ": tall enough for a finger");
  }
  assert.ok(both[0] >= 30 && both[1] >= 30, "both ways are met: " + both);
});

test("the client's view and the coach's alike, to the point", () => {
  const r = run();
  const key = (s) => [s.w, s.root, s.sets].join(), rel = (m) => [m.undo.box, m.back.box].flatMap((b) => [b.x - m.pair.x, b.y - m.pair.y, b.w, b.h]), hers = new Map(r.sizes.filter((s) => s.client).map((s) => [key(s), s])); assert.strictEqual(hers.size, 44);
  for (const s of r.sizes.filter((x) => !x.client)) { const c = rel(s.m), h = rel(hers.get(key(s)).m); assert.ok(c.every((v, k) => near(v, h[k], 0.2)), at(s) + ": " + JSON.stringify([c, h])); }
});

test("a finger on each does what it did, side by side and stacked: Back to set 3 goes back to it, Mark not done asks first", () => {
  const r = run();
  for (const n of ["side", "stack"]) assert.deepStrictEqual(r.taps[n], { back: { pair: false, words: "Complete set →" }, undo: { asks: "Mark sets 1 and 2 as not done?" } }, n);
});
