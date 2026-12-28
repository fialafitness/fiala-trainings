// v398's check round 12 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r12-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r12-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const CAME = "The alert came.", OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.", NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const HINT = "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.";

test("check round 12, Y1: the test settles during a detour (Back to Settings): Notifications again shows its outcome (in front, locked, none), never the page's plain words; a late alert still turns \"No alert yet\"; five minutes on it is forgotten (round 7, N5)", () => {
  assert.strictEqual(r.y1Front, OPEN, "the alert in front while on Settings"); assert.strictEqual(r.y1Locked, CAME, "the alert while locked on Settings");
  assert.strictEqual(r.y1None, NOTYET, "no alert"); assert.strictEqual(r.y1NoneLate, CAME, "the late alert");
  assert.strictEqual(r.y1Old, HINT, "five minutes on");
});

test("check round 12, Z1: the answer cut by the lock once asked: read before the alert is due, the order to lock again (\"if it went through\"), and locked again the alert is heard; read once it is due, \"Checking…\"", () => {
  assert.strictEqual(r.z1Early, "Lock your iPhone again: if it went through, the alert comes in a few seconds.", "before it is due");
  assert.strictEqual(r.z1Came, CAME, "locked again, the alert while locked"); assert.strictEqual(r.z1Due, "Checking whether the alert came\u2026", "once it is due");
});

test("check round 12, Z2: a lock that ended seconds before a slow answer: the answer read on screen orders the lock, its time counted from the answer (no \"No alert yet\" 3 s on); a lost answer then gets the lost answer's words, not the lock's", () => {
  assert.strictEqual(r.z2Order, "Lock your iPhone now: the alert comes in about 5 seconds."); assert.strictEqual(r.z2Later, "Lock your iPhone now: the alert comes in about 5 seconds.", "3 s after the answer");
  assert.strictEqual(r.z2Lost, "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.");
});

test("check round 12, Y2: the order said again later, before the alert is due, carries no count of seconds: back early from the lock (\"again\"), Back and Notifications again (\"now\"), his Mac's words the same way", () => {
  assert.strictEqual(r.y2Order, "Lock your iPhone now: the alert comes in about 5 seconds.", "at the answer");
  assert.strictEqual(r.y2Unlock, "Lock your iPhone again: the alert comes in a few seconds.", "back early from the lock");
  assert.strictEqual(r.y2Detour, "Lock your iPhone now: the alert comes in a few seconds.", "Back and Notifications again");
  assert.strictEqual(r.y2MacOrder, "The alert comes in about 5 seconds."); assert.strictEqual(r.y2MacDetour, "The alert comes in a few seconds.", "his Mac, Back and Notifications again");
  assert.strictEqual(r.y2MacTab, "The alert comes in a few seconds.", "his Mac's tab put away and back");
});
