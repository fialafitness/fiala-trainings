// v398's check round 6 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end, the real worker, library and
// function together). The worker's and the function's fixes are tested in push-v398.test.js; the app's here, on the real page in headless Chrome
// (push-v398-r6-probe.mjs, made-up people, the app's own stand-ins; the 20 s and the function's 5 s shortened).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r6-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const LOCK = "Lock your iPhone now: the alert comes in about 5 seconds.", CAME = "The alert came.", MISSED = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.", OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";   /* MISSED: since round 7 no verdict by the clock, only words true whenever read */

test("check round 6, L1, M2: \"No alert came\" is not the last word: the alert that comes later (a slow push service) turns it, by the worker's note back from the lock or its message on a page left open", () => {
  assert.strictEqual(r.queued.said, LOCK); assert.strictEqual(r.missedFirst.said, MISSED); assert.strictEqual(r.lateNote.said, CAME);
  assert.strictEqual(r.missedAgain.said, MISSED); assert.strictEqual(r.lateMessage.said, OPEN, "an iPhone's page in front as it came");
});

test("check round 6, L2, M1: an answer read while the phone was locked gives no order to lock: back from the lock once the alert is due it checks, then says (back before it is due, the order to lock again: round 11, W1, X1)", () => {
  assert.strictEqual(r.unlockChecking.said, "Checking whether the alert came\u2026");
  assert.strictEqual(r.unlockVerdict.said, MISSED);
});

test("check round 6, L3, M4: the worker's word stands over any answer: heard while the answer stalled, or after an answer that couldn't be sure (offline)", () => {
  assert.strictEqual(r.cameDuringStall.said, OPEN);
  assert.strictEqual(r.offline.said, "Couldn\u2019t send. Check the connection and try again."); assert.strictEqual(r.offlineCame.said, OPEN);
});

test("check round 6, M3: an older copy of the function (it echoes no number, its alert carries none) is named, never \"No alert came\"", () => {
  assert.strictEqual(r.oldFn.said, "The push function holds an older copy: deploy it again with this release\u2019s code.");
  assert.strictEqual(r.oldFnLater.said, r.oldFn.said, "and stays");
});

test("check round 6, L4: an address with no record of whose is given up at the next look; another sign-in's whose give-up fails keeps its record, and the next look gives it up", () => {
  assert.deepStrictEqual({ log: r.noRecord.log, held: r.noRecord.held }, { log: ["unsubscribe https://web.push.apple.com/made-up-2"], held: null });
  assert.deepStrictEqual({ log: r.failedGiveUp.log, kept: !!r.failedGiveUp.mark }, { log: ["unsubscribe failed"], kept: true });
  assert.deepStrictEqual({ log: r.retriedGiveUp.log, mark: r.retriedGiveUp.mark, held: r.retriedGiveUp.held }, { log: ["unsubscribe https://web.push.apple.com/made-up-3"], mark: null, held: null });
});
