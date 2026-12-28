// v398's check round 7 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). Round 7 took the clock out
// of "did it come": no "No alert came" verdict by a timer any more, but words true whenever read ("No alert yet…") once the alert's own time has
// passed, and "The alert came." the moment the worker's note is heard or read. The app's side here, on the real page in headless Chrome
// (push-v398-r7-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s shortened to 0.3 s).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r7-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const LOCK = "Lock your iPhone now: the alert comes in about 5 seconds.", CAME = "The alert came.", NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const LOCKED = "No answer before your iPhone was locked. If the alert didn\u2019t come, try again.", HINT = "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.";

test("check round 7, N2, P6: the alert's own time counts from the ask, after a first save that took 3 s: no \"No alert yet\" before it", () => {
  assert.strictEqual(r.slowSaveAsked, LOCK); assert.strictEqual(r.slowSaveBefore, LOCK); assert.strictEqual(r.slowSaveAfter, NOTYET);
});

test("check round 7, N6, P1: unlocked once the function has sent it, before the alert's time: \"Checking…\" until then (round 9, S2; before it is due the order to lock stands: round 10, U4), then \"No alert yet\"; the note later turns it", () => {
  assert.strictEqual(r.earlyUnlock, "Checking whether the alert came\u2026", "locked as told and back once it is due (the function's 0.3 s here): no order to lock again (round 9, S2; round 10, U4)"); assert.strictEqual(r.earlyLater, NOTYET); assert.strictEqual(r.earlyCame, CAME);
});

test("check round 7, P2, P7: a computer's alert in front reads \"The alert came.\"; the worker heard while the answer is still out says so at once, and the answer changes nothing", () => {
  assert.strictEqual(r.macCame, CAME);
  assert.deepStrictEqual({ said: r.cameWhileSending, testing: r.testingThen }, { said: CAME, testing: false }, "and the button free again at once (round 8, R5)"); assert.strictEqual(r.cameAfterAnswer, CAME);
});

test("check round 7, P5: a tap within the 5 s pace says nothing was sent for it; an alert of that very test (the browser's own resend of a lost ask) is still heard", () => {
  assert.strictEqual(r.soon, "Already asked a moment ago: lock your iPhone now. If no alert comes, try again in a few seconds."); assert.strictEqual(r.soonCame, CAME);
});

test("check round 7, N3: locked during the look (the function asked again after a lost answer): never \"Couldn't reach the push function\"", () => {
  assert.ok([LOCKED, NOTYET].includes(r.lockDuringLook), r.lockDuringLook);
});

test("check round 7, N5: a test five minutes old is forgotten: opened again, the plain words; nothing comes back by itself at a later unlock", () => {
  assert.deepStrictEqual({ said: r.forgotten, wait: r.forgottenWait }, { said: HINT, wait: false });
});

test("check round 7, N1: a look giving up an address with no record shows the switch off at once; Allow meanwhile waits for the give-up and keeps its own new address's record", () => {
  assert.strictEqual(r.lookingOff.checked, "false");
  assert.deepStrictEqual({ checked: r.allowAfterGiveUp.checked, held: r.allowAfterGiveUp.held, markEp: r.allowAfterGiveUp.mark && r.allowAfterGiveUp.mark.ep, saved: r.allowAfterGiveUp.mark && r.allowAfterGiveUp.mark.saved }, { checked: "true", held: "https://web.push.apple.com/made-up-3", markEp: "https://web.push.apple.com/made-up-3", saved: true });
  const log = r.allowAfterGiveUp.log; assert.ok(log.indexOf("unsubscribe https://web.push.apple.com/made-up-2") < log.indexOf("subscribe"), JSON.stringify(log));
});

test("check round 7, N4: Off whose give-up fails keeps an \"off\" record, so the sign-out after it still drops the address and gives it up", () => {
  assert.deepStrictEqual({ checked: r.offFailed.checked, off: r.offFailed.mark && r.offFailed.mark.off }, { checked: "false", off: true });
  assert.ok(r.signOutAfter.log.some((l) => l.startsWith("answered push_drop")) && r.signOutAfter.log.some((l) => l.startsWith("unsubscribe https://web.push.apple.com/made-up-3")), JSON.stringify(r.signOutAfter.log));
  assert.deepStrictEqual({ mark: r.signOutAfter.mark, held: r.signOutAfter.held }, { mark: null, held: null });
});
