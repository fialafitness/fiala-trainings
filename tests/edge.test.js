// The strip under the clock (the blur over the top bar). v347 (his report of 5 Dec 2026, with a screenshot: "blurred top line profile picture
// etc .. only happens sometime") and v352 (his report the same evening, after v351: "The blur is back .. make sure you always put tests in place
// that new feature never breaks the old ones" (his correction: "The old ones")). iOS draws the strip itself: a solid colour read from a pinned box at least 90% of the screen
// wide at the top (#topEdge), or, when a read finds none, its soft blur over the bar (the logo and the photo smeared). It reads at pinned
// changes and keeps what it read, so the app reads again (#edgeNudge shown and hidden) whenever something over the strip goes, at launch, on
// coming back, after a video leaves full screen, after a touch, and every 2 seconds while nothing lies over the strip (measured on the iOS
// 27.2 simulator: a read left empty, the logo's sharpest step 26 against 169, came back sharp at the next read). These guard all of it.
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "edge-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8"), src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const read = (r, n) => r.reads === n && r.endsAsItWas;   // n shows and hides, and #edgeNudge as it was (two to a read)

test("the colour strip: #topEdge pinned full width at the strip, the page's own colour, painting nothing; #edgeNudge a pinned point; the header narrower than 90% (never taken for the strip)", () => {
  assert.ok(html.includes('<div id="topEdge" aria-hidden="true"></div>\n<div id="edgeNudge" aria-hidden="true"></div>'), "both are children of the page");
  const te = /#topEdge \{[^}]*\}/.exec(html); assert.ok(te, "#topEdge's rule");
  for (const want of ["position: fixed;", "top: env(safe-area-inset-top, 0px);", "left: 0; right: 0;", "height: 0; padding: 8px 0; box-sizing: content-box;", "background-color: var(--surface); background-clip: content-box;"]) assert.ok(te[0].includes(want), "#topEdge keeps " + want);
  assert.ok(html.includes("#edgeNudge { position: fixed; left: 0; bottom: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }") && html.includes("#edgeNudge[hidden] { display: none; }"));
  assert.ok(/header \{\s*position: fixed;[^}]*?top: env\(safe-area-inset-top, 0px\); left: 0; right: 0;\s*z-index: 5;\s*width: 75%; margin: 0 auto;/.test(html), "the header stays 75% wide (v363: pinned to the screen, fixed, no longer sticky: still a pinned box, so still narrower than 90%)");
  assert.ok(html.includes("body.ow-on > :not(header):not(#oneWin):not(#topEdge):not(#edgeNudge):not(script)"), "a window that lost Fiala keeps the strip");
});

test("v347: read again at launch, when one of the page's own children (a sheet, a menu's dim) goes or comes, when anything is added to the page, on coming back, at pageshow and after full screen", () => {
  assert.ok(P.launch.reads >= 4 && P.launch.endsAsItWas, "at launch");
  assert.ok(P.observed, "the page's children watched for hidden and class, the page for children added or taken");
  assert.ok(read(P.sheetGone, 4), "a sheet gone: read 60 ms and 500 ms after");
  assert.ok(read(P.childAdded, 4), "something added to the page");
  assert.ok(read(P.back, 4) && read(P.pageshow, 4) && read(P.fullscreen, 4), "back on screen, pageshow, a video out of full screen");
});

test("v347 round 15: never while the message banner lies on the strip's line (iOS would read its frost)", () => {
  assert.ok(read(P.bannerReport, 0) && read(P.bannerBeat, 0));
});

test("v352 (\"The blur is back\"): read again every 2 seconds while the app is on screen and nothing lies over the strip, and after a touch; never under a sheet, with the keys up or hidden", () => {
  assert.ok(P.beatEvery.includes(2000), "every 2 seconds");
  assert.ok(read(P.beatCalm, 2), "a beat: one read");
  assert.ok(read(P.beatSheet, 0) && read(P.touchSheet, 0), "a sheet up: none (it would read the dim)");
  assert.ok(read(P.keysBeat, 0) && read(P.keysTouch, 0), "the keys up: none (iOS slides the page then)");
  assert.ok(read(P.touchThenKeys, 0), "a tap into a box: the keys up by the time its reads come, none (round 37 F1: checked when they come)");
  assert.ok(read(P.hiddenBeat, 0), "off screen: none");
  assert.ok(read(P.touch, 4), "a touch ends: read soon after");
  assert.ok(P.tapRender.changes === 4 && P.tapRender.endsAsItWas, "a tap that repaints the page: its touch's read and the page's report of it begin in one frame, and still read (round 38: two begun together cancelled out)");
  const over = /EDGE_OVER = "([^"]*)"/.exec(src), overs = over ? over[1].split(/,\s*/) : [];   // round 37 F2: in the list itself (three of these names are found elsewhere in main.js too)
  for (const sel of [".sheet-bg:not([hidden])", "#msgBanner:not([hidden])", "#msgDim:not([hidden])", "#ctxDim:not([hidden])", "#kbbar:not([hidden])", "#oneWin:not([hidden])", ".pa-ask", ".hq-ask", ".pic-view", ".crop-view", ".swipe-under"]) assert.ok(overs.includes(sel), "over the strip: " + sel);
});

test("v355 (his report on v354, the blur stayed \"Till I close and refresh app\"): something left in the page with nothing on screen, or a short viewport with no box selected, never stops the reads; a cover really shown over the top, or a box with the caret, still does", () => {
  for (const k of ["shortNoBox", "staleNone", "staleHidden", "staleClear", "staleNoSize", "staleLow"]) assert.ok(read(P[k], 2), k + ": read");
  assert.ok(read(P.shortNoBoxTouch, 4), "and after a touch");
  assert.ok(read(P.coverShown, 0) && read(P.coverShownTouch, 0), "a picture shown over the top: none");
  assert.ok(read(P.boxNoShort, 0), "a box with the caret, its keys still coming: none");
  assert.ok(src.includes("const keysUp = () => { try { return typingIn(document.activeElement); } catch (_) { return false; } };"), "the keys: a box that types has the caret");
});
