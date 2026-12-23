// v370 (his "Yes fix both", 10 Dec 2026, after the pictures Template-superset-fix-light.jpg and -dark.jpg in .claude/mockups/foot-wait-v369/): a larger
// Text Size chosen while a long note is open grows the note's box with its words (v368's check round 2, R2-1: it kept its height and hid the last
// lines until a tap); a template's superset keeps 10 points under its last panel, as at its sides (it sat on the card's edge: a template has no card
// foot). In headless Chrome (v370-probe.mjs, a 402-point phone). Both fail on v369.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v370-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("a larger Text Size chosen while a long note is open (read in the middle, no keyboard): the note's box grows with its words, none hidden; the Text Size back again leaves it as it is (the box never shrinks there)", () => {
  const { start, bigger, back } = ok(P(), "textSize");
  assert.deepStrictEqual([start.page, start.focused, start.root], ["note", false, ""], "the note's own page, read with no keyboard, the default size");
  assert.ok(start.h >= start.full - 1, "whole before: " + JSON.stringify(start));
  assert.strictEqual(bigger.root, "19.76px", "the larger Text Size reached the app (17 -> 21 points: 16 x 21/17)");
  assert.ok(bigger.h >= bigger.full - 1, "whole after a larger Text Size: " + JSON.stringify(bigger));
  assert.ok(back.root === "" && back.h === bigger.h && back.h >= back.full - 1, "back to the default: the box kept, never shrunk: " + JSON.stringify(back));
});

test("a template's superset in his Coach view (and its cards drawn as the client sees cards, set by script: a template has no Client view): its last exercise ends as far from the card's edge as at its sides (v370: its panel 10 points from the edge; v393, no panels: its words and boxes 16, as at its sides); a single exercise's card unchanged", () => {
  const r = ok(P(), "template");
  for (const look of ["coach", "clientLook"]) {
    const m = r[look];
    assert.ok(m && m.tpl && m.multi, look + ": a template's superset: " + JSON.stringify(m));
    assert.ok(Math.abs(m.below - m.side) <= 1 && m.side >= 8, look + ": as far from the card's edge as from its sides: " + JSON.stringify(m));
    assert.strictEqual(m.single, 0, look + ": a one-exercise card's row still reaches its card's edge, as before (no panel there)");
  }
});
