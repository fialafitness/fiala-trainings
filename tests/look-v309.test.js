// v309 (the owner's screenshot, 15 Nov 2026: "the blue border stays after clicking"): the Plan picker (a client's card; the Monthly report's
// Month shares the rule) leaves no ring after a tap: the browser's own ring is never drawn round these pickers, and a keyboard's place shows the
// app's own ring instead (2 points in the app's purple, 2 off, round corners), as every other control wears it. Until now the CSS rules were
// pinned as text. Here headless Chrome lays out the real card and puts the picker under a touch, then under the keyboard (look-v309-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v309-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());

test("v309: a tap on the Plan picker leaves no ring round it", () => {
  assert.ok(!P.error, P.error); assert.ok(P.open, "the picker on the card");
  assert.ok(P.tapped.focused, "the tap gave it the focus");
  assert.strictEqual(P.tapped.sel.style, "none", "no browser ring on the picker");
  assert.ok(!P.tapped.wrap.keys && P.tapped.wrap.style === "none", "and none of the app's");
});

test("v309: reached with the keyboard (Tab), the picker shows the app's own ring round its value and chevrons (2 points, the app's purple, 2 off, 8-point corners), never the browser's", () => {
  assert.ok(!P.error, P.error);
  const k = P.keys; assert.ok(k.focused, "the keyboard's place on it");
  assert.strictEqual(k.sel.style, "none", "no browser ring on the picker itself");
  assert.deepStrictEqual([k.wrap.keys, k.wrap.style, k.wrap.width, k.wrap.color, k.wrap.offset, k.wrap.radius], [true, "solid", "2px", k.brand, "2px", "8px"]);
});
