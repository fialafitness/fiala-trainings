// v348 (the owner's ask of 5 Dec 2026, his iPhone, live v347, a screenshot): "Now the sent button is not centered can you fix that". The note sheet's
// chat box was 44 points tall, its arrow 9 from the top and 3 from the foot; v348 made it 38, the arrow 4 from the top, the foot and the side on one
// line, and at the foot as the box grows (measured on the iOS 27.2 simulator: 2, 3 and 5 lines 62, 86 and 134; past 5 lines the box scrolls). No
// test measured it. Here headless Chrome lays out the real sheet (look-v348-probe.mjs, a made-up client) on a 402-point phone, light and dark.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...a) => JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v348-probe.mjs"), ...a], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const LOOKS = { light: run(), dark: run("dark") };
const near = (a, b, what) => assert.ok(typeof a === "number" && Math.abs(a - b) < 0.5, what + " (" + a + ", wanted " + b + ")");

test("v348: the note sheet's chat box is 38 tall on one line, its send arrow 4 from the box's top, foot and side, centred as in Messages; as the answer grows the arrow stays at the foot, 4 from it (62, 86 and 134 tall at 2, 3 and 5 lines; past 5 lines the box scrolls) (light and dark)", () => {
  for (const [look, P] of Object.entries(LOOKS)) {
    assert.ok(!P.error, look + ": " + P.error); assert.ok(!P.noBar, look + ": the chat has its send bar");
    const one = P.rows[0];
    near(one.field, 38, look + ": one line: the box 38 tall"); near(one.top, 4, look + ": the arrow 4 from its top"); near(one.foot, 4, look + ": 4 from its foot"); near(one.side, 4, look + ": 4 from its side");
    const tall = Object.fromEntries(P.rows.map((r) => [r.lines, r.field]));
    near(tall[2], 62, look + ": 2 lines"); near(tall[3], 86, look + ": 3 lines"); near(tall[5], 134, look + ": 5 lines");
    for (const r of P.rows) { near(r.foot, 4, look + ": " + r.lines + " lines: the arrow 4 from the foot"); near(r.side, 4, look + ": " + r.lines + " lines: 4 from the side"); }
    assert.deepStrictEqual(P.rows.slice(5).map((r) => [r.field, r.scrolls]), [[134, true], [134, true]], look + ": past 5 lines the box stays 134 and scrolls");
    assert.deepStrictEqual([P.again.field, P.again.top, P.again.foot], [38, 4, 4], look + ": emptied: back to 38, the arrow centred");
  }
});
