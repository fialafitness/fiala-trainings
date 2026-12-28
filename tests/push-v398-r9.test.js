// v398's check round 9 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r9-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r9-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const fnSrc = fs.readFileSync(path.join(here, "..", "supabase", "functions", "push", "index.ts"), "utf8");
const LOCK = "Lock your iPhone now: the alert comes in about 5 seconds.", CHECK = "Checking whether the alert came\u2026", NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";

test("check round 9, T1: a test older than five minutes is settled before it is forgotten: after a long lock, never \"Lock your iPhone now\" for good", () => {
  assert.strictEqual(r.longLockBefore, LOCK); assert.deepStrictEqual({ said: r.longLockAfter, wait: r.longLockWait }, { said: NOTYET, wait: false });
});

test("check round 9, S2: locked as told and back once the alert is due (the function has sent it): no order to lock again, then \"No alert yet\" once its time has passed (before it is due the order stands: round 10, U4)", () => {
  assert.strictEqual(r.lockOrder, LOCK); assert.strictEqual(r.backDue, CHECK); assert.strictEqual(r.backLater, NOTYET);
});

test("check round 9, S1, T2: a 429 says \"Already asked a moment ago\", true whoever asked; on a phone with the order to lock (an alert is likely on its way), on a computer no tap", () => {
  assert.strictEqual(r.soonPhone, "Already asked a moment ago: lock your iPhone now. If no alert comes, try again in a few seconds.");
  assert.strictEqual(r.soonBack, CHECK, "locked as told and back once it is due");
  assert.strictEqual(r.soonMac, "Already asked a moment ago. If no alert comes, try again in a few seconds.");
});

test("check round 9, S5: the test's first save fails while the phone is locked: never asked, so nothing awaited: no \"No alert yet\", no reload held", () => {
  assert.strictEqual(r.saveFailedLocked, "No answer before your iPhone was locked. If the alert didn\u2019t come, try again.");
  assert.strictEqual(r.saveFailedWait, false); assert.strictEqual(r.saveFailedLater, r.saveFailedLocked);
});

test("check round 9, S4: Off whose give-up outlasts the page's own wait, then Allow: the address still being given up is never taken back; once given up, Allow gets a new one", () => {
  assert.deepStrictEqual({ checked: r.allowDuringGiveUp.checked, foot: r.allowDuringGiveUp.foot }, { checked: "false", foot: "Couldn\u2019t turn alerts on here. Try again." });
  assert.deepStrictEqual({ checked: r.allowAfterGiveUp.checked, held: r.allowAfterGiveUp.held }, { checked: "true", held: "https://web.push.apple.com/made-up-4" });
});

test("check round 9, S3, T4: the function's header, which he reads in the dashboard, says what it does now (once in 5 seconds, the test's own number)", () => {
  const head = fnSrc.slice(0, fnSrc.indexOf("export const PUBLIC_KEY"));
  assert.ok(/once in 5\s*\/\/\s*seconds|once in 5 seconds/.test(head) && !/10 seconds/.test(head) && /`id`/.test(head), head);
});
