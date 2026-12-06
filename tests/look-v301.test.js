// v301 (the owner's ask, 15 Nov 2026: every workout reads in the unit picked, 135 lb shows as 61.2 kg): the Last time and Best bubble of an
// exercise logged in pounds before the client switched to kilograms says "Logged as 135 lb × 5" under the numbers and the day, grey, on one line
// (the approved picture). units.test.js reads the words and pins the CSS rule as text. Here headless Chrome lays out the real bubble
// (look-v301-probe.mjs, a made-up client).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v301-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());

test("v301: the bubble says what was logged (\"Logged as 135 lb × 5\") under the numbers in kilograms and the day, from the numbers' column to the day's end, grey, on one line", () => {
  assert.ok(!P.error, P.error); assert.ok(P.opened, "the bubble opens");
  assert.ok(P.rows.length >= 1, "its rows");
  for (const r of P.rows) {
    assert.strictEqual(r.v, "61.2 kg × 5", r.k + ": in kilograms");
    assert.ok(r.o && r.o.text === "Logged as 135 lb × 5", r.k + ": what was logged");
    assert.ok(r.o.box.y >= r.nums.b - 0.5 && r.o.box.y >= r.day.b - 0.5, r.k + ": under the numbers and the day");
    assert.ok(Math.abs(r.o.box.x - r.nums.x) <= 0.5 && r.o.box.x > r.key.r, r.k + ": in the numbers' column, not under the words");
    assert.strictEqual(r.o.lines, 1, r.k + ": one line"); assert.ok(r.o.h < r.o.lh * 1.5, r.k + ": one line high");
    assert.strictEqual(r.o.color, P.grey, r.k + ": grey");
  }
});
