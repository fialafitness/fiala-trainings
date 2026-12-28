// The freeze of 28 Dec 2026 (seen on the iOS 27.2 simulator while the slide-up cards were checked, then made to happen on v399's own files with
// nothing but a person's steps: the app opened, left and come back to, a client with a 4-week plan opened for the first time: about every other try).
// A client's week marks the names too long for their chip (fitChips) and measured them again once the letters were in, through document.fonts.ready;
// WebKit can hold that promise settled while the status still says "loading" (one letter file from memory and one still to come, asked for in one
// drawing, which is what happens after iOS turned the look light and dark for its pictures of the app), and a settled promise answers before anything
// else may run: the page asked for good, the letters could never come in, and the app stood dead until it was closed. In the app since v261.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => { if (!memo) { memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "freeze-letters-probe.mjs")], { encoding: "utf8", timeout: 240000, maxBuffer: 16 * 1024 * 1024 }).trim().split("\n").pop()); } if (memo.error) throw new Error(memo.error); return memo; };

test("a client's week drawn while a letter file is still on its way never stops the app: the letters' state is asked for a few times, not without end", () => {
  const r = probe();
  assert.strictEqual(r.drawn.loop, false, "an endless loop: the state asked for " + r.drawn.most + " times with nothing else let run");
  assert.ok(r.drawn.most <= 20, "asked for " + r.drawn.most + " times in one go");
  assert.deepStrictEqual(r.drawn.marks, { Legs: false, "Shoulders and arms": true });
});
test("the names are measured again by themselves the moment the letters are in, and then the page is left alone", () => {
  const r = probe(), right = { Legs: true, "Shoulders and arms": true };
  assert.deepStrictEqual(r.in.then, right, "the letters came in wider, and nothing drew the page again");
  assert.deepStrictEqual([r.quiet, r.quietAll], [0, 0], "still looking after they came: [the names measured, any look at all] in 1.5 s");
  // the letters 2.2 s late, as at a first open on a weak signal (looks further and further apart left the wrong names faded up to 4 s after them; the review of 28 Dec 2026)
  assert.deepStrictEqual(r.in.soon, right, "within 0.4 s of them, where \"ready\" had settled long before (WebKit's odd state)");
  assert.deepStrictEqual([r.pending.before, r.pending.soon], [{ Legs: false, "Shoulders and arms": true }, right], "and where it settles with them, as most times (v400 did)");
  // one wait serves the whole page: a month opened while the week's letters are on their way is measured again with them (0.2 s after its own drawing here)
  assert.deepStrictEqual([r.month.before, r.month.soon], [{ Legs: false, "Shoulders and arms": true }, right], "a month opened meanwhile, within 0.4 s of them");
});
test("letters that never come are waited for three times, 20 s each, then no more, and the next ones get their looks again", () => {
  const r = probe();
  assert.strictEqual(r.never.loop, false);
  assert.ok(r.never.asks >= 4 && r.never.asks <= 6, "the names measured with the drawing and once after each wait, no more: " + r.never.asks);
  assert.ok(r.never.looks >= 1000 && r.never.looks <= 1300, "looks at the letters' state in all: " + r.never.looks);
  assert.ok(r.again >= 4, "after letters that came, the next ones were looked for " + r.again + " times");
});
