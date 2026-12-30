// v336 (the owner's pick of 3 Dec 2026: "Small leftovers first", then "Build it" after the picture Finish-early-leftovers, then "Release"): a stopped
// exercise's line ends in Resume while its card runs, in the client's app and the coach's Client view. Its check rounds' fixes had a pinned CSS rule
// (finish-part.test.js) or nothing. Here headless Chrome plays them on the real page (look-v336-probe.mjs, a made-up client, the client's look):
// Walking lunge stopped after set 1 with Discomfort, Step-up going on, the card on set 3.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v336-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + (P[k] && P[k].error)); return P[k]; };
const LINE = "Finished early, ✓ 1 of 3 sets · Discomfort";   // v395: the one rule's line (an orange checkmark VoiceOver hears as "Finished early", the reason after a dot)

test("v336 (check round 2, R2-4): Resume tapped while looking back at set 2: the look-back goes, the card is back on its set 3, and the exercise joins there, its reason gone", () => {
  const r = ok("tap");
  assert.deepStrictEqual([r.start.resume, r.start.label, r.start.line, r.start.chips], [true, "Resume Walking Lunge", LINE, "1,2,*3 of 3"], "the stopped exercise's line ends in Resume");
  assert.deepStrictEqual([r.back.lookingBack, r.back.pair, r.back.chips, r.back.resume], [true, true, "1,*2 of 3,3", true], "set 2 looked back at: Mark not done | Back to set 3, Resume still on the line");
  assert.deepStrictEqual([r.after.lookingBack, r.after.pair, r.after.chips, r.after.complete], [false, false, "1,2,*3 of 3", "Complete Last Set →"], "after Resume: the card on its set, no look-back left");
  assert.deepStrictEqual([r.after.resume, r.after.line], [false, null], "the exercise back in play: its stopped line gone");
  assert.deepStrictEqual(r.rowA, { setsDone: 2, done: false, reason: "" }, "it joins at the card's set (set 2 missed counts as passed), Discomfort gone");
});

test("v336 (check round 1, F3): Resume from the keyboard (Enter) puts the keyboard's place on the exercise back in play, in its set's box", () => {
  const r = ok("keys");
  assert.strictEqual(r.ready, true, "Resume takes the keyboard's place");
  assert.deepStrictEqual([r.after.tag, r.after.row, r.after.shown, r.after.resumed], ["INPUT", "a", true, true], "on Walking Lunge's box: " + r.after.label);
});

test("v336 (check round 2, R2-2): Resume on the running card only: none on a card still to come opened for a look (its stopped line shows), nor on a finished workout's card", () => {
  const t = ok("tap"); assert.deepStrictEqual([t.start.resume, t.start.line], [true, LINE], "while its card runs, the stopped exercise's line ends in Resume");
  const r = ok("peek");
  assert.strictEqual(r.ahead, true, "Exercise 2 still to come");
  assert.deepStrictEqual(r.peek, { peek: true, line: LINE, resume: false }, "opened for a look: the line, with no Resume");
  const f = ok("finished");
  assert.deepStrictEqual(f, { locked: true, opened: true, rowA: true, resume: false }, "a finished workout's card opened: no Resume");
});
