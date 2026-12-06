// v311 (his picks after the pictures, 16 Nov 2026): Progress's colours, the lighter gold for strength (his pick: --gold read brown as a bar on
// white), Apple Health's comparison grey, and Look up an exercise as a search capsule with a magnifier (the picture's grey; iOS 27 has no search
// field inside a page to measure). Only the CSS was pinned as text. Here headless Chrome lays out the real tab, light and dark
// (look-v311-probe.mjs, a made-up client getting stronger at the back squat).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v311-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const COLOURS = { light: { gold: "rgb(194, 155, 62)", cmp: "rgb(233, 233, 235)", grey: "rgb(138, 138, 142)", thenInk: "rgb(29, 29, 31)" }, dark: { gold: "rgb(224, 194, 104)", cmp: "rgb(56, 56, 59)", grey: "rgb(152, 152, 159)", thenInk: "rgb(255, 255, 255)" } };

test("v311: Getting stronger's newest bar in the lighter gold with dark words, its first time's in Health's comparison grey, light and dark", () => {
  assert.ok(!P.error, P.error);
  for (const m of ["light", "dark"]) {
    const x = P[m], c = COLOURS[m]; assert.ok(x.now && x.then, m + ": both bars drawn");
    assert.deepStrictEqual([x.now.bg, x.now.ink], [c.gold, "rgb(29, 29, 31)"], m + ": the newest, gold, dark words");
    assert.deepStrictEqual([x.then.bg, x.then.ink], [c.cmp, c.thenInk], m + ": the first time, Health's grey");
  }
});

test("v311: Look up an exercise is a 40-point search capsule with 20-point corners in the search grey, the magnifier inside at its start and the hint in Health's grey; typed in, its clear × sits inside the capsule at its end, centred (it fell under the field)", () => {
  assert.ok(!P.error, P.error);
  for (const m of ["light", "dark"]) {
    const x = P[m], c = COLOURS[m]; assert.ok(x.input && x.input.box, m + ": the capsule");
    assert.deepStrictEqual([x.input.box.h, x.input.radius, x.input.bg, x.input.ph], [40, "20px", c.cmp, c.grey], m + ": capsule, fill, hint");
    assert.ok(x.mag && x.mag.x > x.input.box.x && x.mag.r < x.input.box.x + 40 && Math.abs((x.mag.y + x.mag.h / 2) - (x.input.box.y + 20)) < 1, m + ": the magnifier inside, at the start, centred");
    assert.strictEqual(x.magColor, c.grey, m + ": in Health's grey");
    const k = x.clear; assert.ok(k && k.shown, m + ": the clear × once typed in");
    assert.ok(k.box.r <= k.input.r && k.box.x > k.input.x + k.input.w / 2, m + ": inside, at the capsule's end");
    assert.ok(Math.abs((k.box.y + k.box.h / 2) - (k.input.y + k.input.h / 2)) < 1, m + ": centred on it, never under it");
  }
});
