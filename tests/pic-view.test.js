// Check round 30 (R30-2, R30-3): a picture full screen on black (v351, Record your gym) holds the page under it, as the photo framing does: a
// sideways swipe on it never takes that page Back, and Escape closes the picture alone (before, the note sheet under it closed too).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "pic-view-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
test("a picture full screen holds the swipe back (the page under it stays), and Escape closes it alone", () => {
  assert.strictEqual(out.held, true, "the picture counts as something up, as the photo framing does");
  assert.strictEqual(out.swipe.landed.split(":")[0], "training", "a sideways swipe on the picture leaves the workout under it where it was");
  assert.strictEqual(out.pictureUp, true, "the picture still up");
  assert.deepStrictEqual(out.escape, { pictureUp: false, sheetUp: true }, "Escape: the picture closes, the note sheet under it stays");
});
// Check round 31 (R31-1): a second picture opened over one (the keyboard or VoiceOver reach the page under it) closes the first and gives focus
// back to the thumbnail it was opened from; a sign-out or another window taking Fiala closes the picture and lets Back and the swipe go again.
const r31 = JSON.parse(execFileSync(process.execPath, [path.join(here, "pic-view-r31-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
test("a second picture closes the first and gives focus back to its own thumbnail; a sign-out or another window closes the picture", () => {
  assert.strictEqual(r31.second.up, 1, "one picture up, the newest");
  assert.strictEqual(r31.second.held, true, "it holds Back and the swipe");
  assert.deepStrictEqual(r31.second.afterEscape, { up: 0, held: false, focus: ["thumbA", "thumbB"] }, "closed: focus on the thumbnail the second picture was opened from");
  assert.deepStrictEqual(r31.login, { before: { up: 1, held: true }, after: { up: 0, held: false, focus: ["thumbC"] } }, "the sign-in page closes the picture");
  assert.deepStrictEqual(r31.lose, { before: { up: 1, held: true }, after: { up: 0, held: false } }, "another window taking Fiala closes the picture");
});
