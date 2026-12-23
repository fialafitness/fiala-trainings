// The set slider, squared (his ask, 11 Nov: "it should be more squared … the squares that are not 1 of 10 can have dynamic size based on
// number of set … smallest square should not be smaller that current size of the circle"; his pick: the sets to come stay plain numbers on
// the track, no tile; then "something more frosted glass apple like elegant for set 1/10", his pick of three: the frosted lens; then, asked
// "Are those colors Apple would use?", his pick of Apple's own, measured off its segmented control on iOS 27; then "make the set 2 of 2
// also dynamic … should look 50:50 but make sure the set card does not get smaller than current size"):
// the track has the Weight and Reps boxes' corner; each set is a square of 10 and every set, the one you are on included, takes an equal
// share of the track: never narrower than the old 40-point disc, the one you are on never narrower than its words with 16 either side
// (so with many sets it keeps its words' width and the others share the rest, as before); one done is a fern square of its share. How
// it works is unchanged (tapping a set, the scroll past the width). Measured in WebKit on the test iPhone (the widths are the browser's):
// 335-point track, two sets 161 + 161; three 104 / 109 (Set 2 of 3, its narrowest) / 104; four 109 / 68 / 68 / 68; six and twelve scroll
// as before (109 or 120, then 40s); a lone set the whole track; 613 points (landscape): two 300 + 300, three 198 each, four 148 each.
// v393 (his picks of 22 Dec 2026, the set bar redesign, pictures in .claude/mockups/set-bar/): a capsule again, 40 tall and 6 in, of 28-point
// pills, every set an equal share and the one you are on never narrower than its words with 13 either side (his "make sure the bar that counts sets
// behaves the way my current one does .. including a lot of set or few sets"); done fern, the one you are on a glowing fern outline, the ones ahead
// plain grey numbers. The tests below pin v393's rules; tests/set-bar-v393.test.js measures the page.

import fs from "node:fs";
import { test, assert } from "./assert.js";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const main = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const rule = (sel) => { const i = html.indexOf("\n  " + sel + " {"); if (i < 0) return ""; const a = html.indexOf("{", i) + 1, b = html.indexOf("}", a); return html.slice(a, b).trim(); };   // a rule's declarations, by its selector at a line's start

test("v393: the set bar's track a capsule, 6 in all round (v392: the boxes' 14-point corner, 4 in); the Weight and Reps boxes 22", () => {
  const track = rule(".tracker .tr-chips"), boxes = rule(".setlog .chip.stack");
  assert.ok(/(^|; )border-radius: 999px;/.test(track), track);
  assert.ok(/(^|; )padding: 6px;/.test(track), "the inset: " + track);
  assert.ok(/(^|; )border-radius: 22px;/.test(boxes) && /(^|; )min-height: 66px;/.test(boxes), "the Weight and Reps boxes: " + boxes.slice(0, 160));
});

test("v393: each set a 28-point pill, an equal share of the track, the one you are on included (two sets: half each, his ask: \"should look 50:50\"); the one you are on never narrower than its words with 13 either side; a set done the fern pill", () => {
  const base = rule(".tracker .tr-chips button"), cur = rule(".tracker .tr-chips button.cur"), done = rule(".tracker .tr-chips button.done"), both = rule(".tracker .tr-chips button.cur.done");
  const room = rule(".tracker .tr-chips button.cur::before, .tracker .tr-chips button.cur::after");
  for (const p of ["flex: 1 0 0px;", "min-width: 32px;", "height: 28px;", "padding: 0;", "border-radius: 999px;", "background: transparent;"]) assert.ok(base.includes(p), p + " in: " + base);
  assert.ok(!/(^|; )width:/.test(base), "no width of its own: an equal share of what the track has (a basis of 0 for every set): " + base);
  assert.ok(cur.startsWith("flex: 1 0 0px;") && cur.includes("min-width: max-content;") && !/padding|border-radius|(^|; )width:/.test(cur), "the set you are on: the same share, never narrower than its words, no padding of its own (a padding counts in the basis: two sets came out 145 / 177): " + cur);
  assert.ok(cur.includes("gap: 0;"), "no gap between its words and the room either side: " + cur);
  assert.strictEqual(room, 'content: ""; flex: none; width: 13px;', "the room either side of its words: 13");
  assert.ok(!/width|border-radius|flex/.test(done) && done.includes("background: var(--done);"), "a set done: the shared pill, in fern: " + done);
  assert.ok(both.startsWith("flex: 1 0 0px;") && both.includes("min-width: max-content;") && !/padding|border-radius/.test(both), "back on a set done: worded, the same share: " + both);
  assert.ok(rule(".tracker .tr-chips.fits") === "" && !main.includes("fitsTrack") && !main.includes('classList.add("fits")'), "no spread for a track whose sets fit: the shares fill it, a lone set the whole track");
});

test("v393: the set you are on is a glowing fern outline, nothing filled (his \"only the ones I have finished are green can the set I am currently on have only glowing green outline\"); the glow light in the light block, pale in both dark blocks; the sets ahead grey numbers; back on a set done: fern with the glow", () => {
  const cur = rule(".tracker .tr-chips button.cur"), both = rule(".tracker .tr-chips button.cur.done"), base = rule(".tracker .tr-chips button");
  for (const p of ["background: transparent;", "color: var(--text-primary);", "box-shadow: inset 0 0 0 2px var(--done), var(--set-glow);"]) assert.ok(cur.includes(p), p + " in: " + cur);
  assert.ok(!/var\(--set-cur/.test(cur + both + base), "v392's white (dark: grey) key gone from the bar: " + cur);
  assert.ok(!html.includes("--set-glass"), "the frosted lens gone");
  const darkSys = html.indexOf('\n  @media (prefers-color-scheme: dark) {\n    :root:not([data-theme="light"]) {'), darkPick = html.indexOf('\n  :root[data-theme="dark"] {'), pickEnd = html.indexOf("\n  }\n", darkPick);
  assert.ok(darkSys > 0 && darkPick > darkSys && pickEnd > darkPick, "the page's light, system-dark and chosen-dark blocks");
  const light = "--set-glow: 0 0 10px 2px rgba(60,122,78,0.5);", dark = "--set-glow: 0 0 10px 1px rgba(170,230,178,0.8);";
  const l = html.indexOf(light), d1 = html.indexOf(dark), d2 = html.indexOf(dark, d1 + 1);
  assert.ok(l > 0 && l < darkSys && html.indexOf(light, l + 1) < 0, "light: the fern's glow, in the light block alone");
  assert.ok(d1 > darkSys && d1 < darkPick, "dark: the pale fern's glow, in the system's dark block");
  assert.ok(d2 > darkPick && d2 < pickEnd && html.indexOf(dark, d2 + 1) < 0, "and in the chosen dark theme's");
  assert.strictEqual(html.split("--set-glow:").length - 1, 3, "one light value and the two dark ones, nothing else");
  assert.ok(base.includes("color: var(--text-secondary);"), "the sets ahead: grey numbers");
  assert.ok(both.includes("background: var(--done);") && both.includes("color: var(--done-ink);") && both.includes("box-shadow: var(--set-glow);"), "back on a set done: the fern with the glow: " + both);
});
