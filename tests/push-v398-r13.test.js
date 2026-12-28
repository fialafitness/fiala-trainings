// v398's check round 13 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r13-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r13-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const SERVER = "The server had a problem just now. Try again in a minute.", NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";

test("check round 13, AA1: the function's other refusals (its 502 and 504: nothing sent) have words of their own and await nothing, on screen and after a lock (never \"Check the connection\", never an order to lock)", () => {
  assert.deepStrictEqual({ said: r.aa1Screen, wait: r.aa1ScreenWait }, { said: SERVER, wait: false }, "the 502 on screen");
  assert.deepStrictEqual({ said: r.aa1Locked, wait: r.aa1LockedWait }, { said: SERVER, wait: false }, "the 504 read after a lock");
});

test("check round 13, AA2: a lock during the look counts for its verdict however the look ends (one with no answer at all, the lock over long before its 6 s): never \"Couldn't reach the push function\", the test dated from the ask (\"No alert yet\" once its time has passed)", () => {
  assert.strictEqual(r.aa2, NOTYET);
});

test("check round 13, AB1: a test five minutes old is never forgotten while its answer is still out: the answer read as the page comes back settles at once (\"No alert yet\"), never a \"Lock your iPhone again\" or \"Checking…\" that nothing ends", () => {
  assert.deepStrictEqual({ said: r.ab1, wait: r.ab1Wait }, { said: NOTYET, wait: false });
});

test("check round 13, AB2: a lock that ended half a second before a slow answer: the answer is read as on screen (only one read as the page resumes was held for the unlock): the order to lock, its time from the answer", () => {
  assert.strictEqual(r.ab2, "Lock your iPhone now: the alert comes in about 5 seconds.");
});
