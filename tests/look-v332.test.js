// v332 (his pick A, 2 Dec 2026, after pictures: "not apple like ... two buttons next to each other"): looking back at a set done, Mark not done and
// Back to set N sit side by side as two equal buttons in Complete set's place, 8 apart, as Apple's Fitness pairs two buttons in a workout card
// (measured on the iOS 27.2 simulator: 161 by 56, 8 apart). visible.test.js checks which buttons the row holds; their look had only its CSS
// rules. Here Chrome lays out the real card (look-v332-probe.mjs) on a 402-point phone.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v332-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());

test("v332: a set looked back at: Mark not done, then Back to set N, in one row as wide as Complete set: two equal buttons 8 apart, as tall as Complete set alone, in its 17-point words", () => {
  assert.ok(!P.error, P.error);
  assert.ok(P.chips >= 5 && P.ahead0 && P.ahead0.complete && !P.ahead0.pair, "the set to do: Complete set alone, full width");
  const b = P.back; assert.ok(b && b.pair, "set 2 looked back at: the pair");
  assert.strictEqual(b.kids.length, 2, "two buttons");
  const [u, c] = b.kids; assert.ok(/undo-set/.test(u.cls) && /complete/.test(c.cls), "Mark not done first, Back to set N second");
  assert.ok(Math.abs(u.box.w - c.box.w) < 0.5, "equal widths: " + u.box.w + " and " + c.box.w);
  assert.ok(Math.abs(c.box.x - u.box.r - 8) < 0.5, "8 apart: " + (c.box.x - u.box.r));
  assert.ok(Math.abs(u.box.x - P.ahead0.complete.x) < 0.5 && Math.abs(c.box.r - P.ahead0.complete.r) < 0.5, "together as wide as Complete set, in its place");
  assert.ok(Math.abs(u.box.y - c.box.y) < 0.5 && Math.abs(u.box.h - c.box.h) < 0.5, "one row, one height");
  assert.ok(Math.abs(u.box.h - P.ahead0.complete.h) < 0.5, "as tall as Complete set alone (" + P.ahead0.complete.h + ")");
  assert.ok(u.box.h >= 44, "a tap target of at least 44");
  assert.deepStrictEqual([u.font, c.font], ["17px", "17px"], "both in Complete set's 17-point words");
});
