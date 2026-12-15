// v380's check round 7 (checks-v316/v380/findings-r7/R7.txt in the parent folder): a trip's swipe back to About in its band (a Mac window with
// classic scroll bars) with nothing changed at all, the window at her own client page's end rounded down: the engines show her page's bar
// only from half a point past the window, round 6's `under` took any fraction, so About's picture was narrowed by the bar while About landed
// without one (15 points, rows 20 off) (R7-1). The same half point in About's own fit, round 3's `fitsNow()`: About ending under half a point
// past the window fits, but its picture was narrowed, by her own conversation too (R7-2). Now both round as the engines do. In headless Chrome
// (v380-r7-probe.mjs, each scene on a fresh page, a styled 15-point scroll bar).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v380-r7-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;
const ROWS = ["title", "limits", "emergency", "doctor", "foot"];

test("R7-1: the window at her page's end rounded down (under half a point past it), nothing changed: her page and About without a bar, and the picture is About as it lands (it was narrowed: 15 points narrower, rows 20 off)", () => {
  const r = ok(P(), "half");
  assert.ok(r.herAt === 0 && r.left.bars === 0 && r.conv.v === "c2" && !r.conv.so, "her page and About with no bar at that height; then the other client's page: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 0 && r.landed.w === r.left.w && r.herNow === 0, "About lands as it was left, with no bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R7-1 (guard): one point shorter, her page with its bar, About keeps it: the picture is About as it lands", () => {
  const r = ok(P(), "bar");
  assert.ok(r.herAt === 15 && r.left.bars === 15 && r.conv.v === "c2" && !r.conv.so, "her page and About with their bar; then the other client's page: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 15 && r.landed.w === r.left.w && r.herNow === 15, "About lands with its bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R7-2: About ending under half a point past the window (rounded down), her own conversation over it, nothing changed: About without a bar, and the picture is About as it lands (round 3's fitsNow narrowed it: 15 points, rows 20 off)", () => {
  const r = ok(P(), "about");
  assert.ok(r.herAt === 0 && r.left.bars === 0 && r.conv.so === "post" && r.conv.bars === 0, "her page and About with no bar; then her conversation over About, no bar: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 0 && r.landed.w === r.left.w, "About lands as it was left, with no bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});
