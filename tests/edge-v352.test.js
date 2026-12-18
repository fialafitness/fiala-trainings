// v352 (the owner's report of 5 Dec 2026, a screenshot of his iPhone after v351: "The blur is back .. make sure you always put tests in place that new
// feature never breaks the old ones"): the app reads the strip under the clock again every 2 seconds while nothing lies over the strip and the keys
// are down (edgeBeat, EDGE_OVER); v355 ("what the Fuck is going on with that blur again ?") made both checks look at what is really there. Check
// round 37 (F2): the list of what lies over the strip was tested as text; edge.test.js still reads it so. Here headless Chrome runs the real page
// (edge-v352-probe.mjs, made-up people): each cover the app lays over the strip is shown as the app shows it, and the 2-second beat's reads are
// counted. (What iOS draws from a read only an iPhone shows.)
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "edge-v352-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const READ = 2;   // one read: #edgeNudge shown, then hidden two frames on
// (v384) Where the beat reads, at least READ: on a busy computer the page's own 2-second beat can land in a 150 ms window too (two reads, 4: in
// v384's nine-zone gates it failed three whole-suite runs, and under load it fails on v382 too). Where something lies over the strip it stays exactly 0.

test("v352 (check round 37, F2): the 2-second re-read of the strip waits while the app lays something over it (the note sheet, the message banner, opened or not, a picture full screen, the time-zone and health questions) or a box has the caret, and reads again once each has gone", () => {
  assert.ok(!P.error, P.error); assert.ok(!P.noBeat, "the app reads the strip again every 2 seconds");
  assert.ok(P.nothing >= READ, "nothing over the strip: the beat reads (" + P.nothing + ")");
  for (const [k, what] of [["sheet", "the note sheet"], ["banner", "the message banner"], ["opened", "the opened banner over its dim"]]) assert.strictEqual(P[k], 0, what + " up: no read");
  for (const [k, what] of [["picture", "a picture full screen"], ["zone", "the time-zone question"], ["health", "the health question"]]) assert.deepStrictEqual(P[k], { shown: true, reads: 0 }, what + " up: no read");
  assert.deepStrictEqual(P.keys, { box: true, reads: 0 }, "a box with the caret (the keys up on a phone): no read");
  for (const k of ["sheetGone", "bannerGone", "pictureGone", "keysGone", "zoneGone", "healthGone"]) assert.ok(P[k] >= READ, k.replace("Gone", "") + " gone: the beat reads again (" + P[k] + ")");
});

test("v355: a cover left in the page that covers nothing (the banner unhidden above the screen) and a short viewport with no box (the keys left up after a lock) no longer stop the 2-second re-read", () => {
  assert.ok(!P.error, P.error); assert.ok(!P.noBeat, "the app reads the strip again every 2 seconds");
  assert.ok(P.bannerAbove.bottom < 0, "(the setup) the banner unhidden, above the screen");
  assert.ok(P.bannerAbove.reads >= READ, "the beat reads (" + P.bannerAbove.reads + ")");
  assert.ok(P.shortNoBox.short === 336 && P.shortNoBox.reads >= READ, "the viewport 336 short with no box: the beat reads " + JSON.stringify(P.shortNoBox));
});
