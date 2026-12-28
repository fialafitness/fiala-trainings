// v398's check round 8 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r8-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r8-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const main = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const LOCK = "Lock your iPhone now: the alert comes in about 5 seconds.", NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";

test("check round 8, R1, Q1: the alert's time begins at the function's answer read on screen: a slow answer keeps the order to lock for the alert's own time, then \"No alert yet\"", () => {
  assert.strictEqual(r.slowAnswer, LOCK); assert.strictEqual(r.slowAnswerLater, LOCK); assert.strictEqual(r.slowAnswerAfter, NOTYET);
});

test("check round 8, Q6: locked during a first save, unlocked before the ask: the answer read on screen orders the lock, never \"Checking…\"", () => {
  assert.strictEqual(r.lockDuringSave, LOCK);
});

test("check round 8, R3, R4, Q2: a second tap within the pace says so truly, and the first test's alert is still heard", () => {
  assert.strictEqual(r.secondTap, "Already asked a moment ago: lock your iPhone now. If no alert comes, try again in a few seconds.");
  assert.strictEqual(r.firstCame, "The alert came.");
});

test("check round 8: no reload into a newer release while a test's alert is awaited (R's note); a note the same moment the page came in front is the lock's (Q3)", () => {
  assert.strictEqual(r.awaiting, true);
  assert.ok(/\|\| filePicking\(\) \|\| pushAwaiting\(\);/.test(main), "watchReleases' busy() waits for it");
  assert.ok(/Number\(at\) > w\.vis \?/.test(main), "came while open only after the page came in front");
});

test("check round 8, Q5: a sign-in while the sign-out's give-up still runs never takes the address being given up as its own", () => {
  assert.deepStrictEqual(r.during, { sub: false });
  assert.deepStrictEqual({ held: r.signInDuringGiveUp.held, mark: r.signInDuringGiveUp.mark, saved: r.signInDuringGiveUp.log.some((l) => l.includes("push_save")) }, { held: null, mark: null, saved: false });
});
