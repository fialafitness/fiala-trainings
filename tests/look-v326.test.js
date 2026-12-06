// v326 (the outside audit of 20 Nov 2026): the Workouts page's W | M | 6M | Y control is easier to tap: each part's tap area reaches 10 points
// above and under it (44 in all), nothing drawn differently. No test touched it. Here headless Chrome lays out the real page on a 375-point
// phone, asks what lies 9 and 12 points off each part, and taps 9 points off a part (look-v326-probe.mjs, a made-up client).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v326-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());

test("v326: each part of W | M | 6M | Y takes a tap 9 points above or under what is drawn (its 24 points grown to 44), and only that part: 12 points off is nothing", () => {
  assert.ok(!P.error, P.error); assert.ok(P.opened, "the Workouts page with its control");
  assert.deepStrictEqual(P.parts.map((x) => x.range), ["W", "M", "6M", "Y"]);
  for (const x of P.parts) assert.deepStrictEqual([x.above9, x.below9, x.above12, x.below12], ["it", "it", "none", "none"], x.range + " (drawn " + x.box.h + " tall)");
});

test("v326: a finger 9 points under M chooses M, 9 above Y chooses Y, 9 under W chooses W", () => {
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual([P.tapUnderM, P.tapAboveY, P.tapUnderW], ["M", "Y", "W"]);
});
