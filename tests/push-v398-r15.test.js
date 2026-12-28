// v398's check round 15 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r15-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r15-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const HEDGED = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.", OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";
const CAME = "The alert came.", ORDER = "Lock your iPhone now: the alert comes in about 5 seconds.", FEW = "Lock your iPhone now: the alert comes in a few seconds.", CHECKING = "Checking whether the alert came\u2026";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.", SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";

test("check round 15, AE1: the hedged order of a lost answer is kept as a queued one's: the earlier test's alert in front ends nothing, locked as told its own alert says \"The alert came.\"; its own never coming, the earlier alert is said once its time has passed, never \"No alert yet\"", () => {
  assert.strictEqual(r.ae1Order, HEDGED); assert.strictEqual(r.ae1After, HEDGED, "the earlier alert in front ends nothing");
  assert.strictEqual(r.ae1Came, CAME, "locked as told, its own alert");
  assert.strictEqual(r.ae1Kept, HEDGED); assert.strictEqual(r.ae1Deadline, OPEN, "its own never came: the earlier alert said at its time");
});

test("check round 15, AE2: an earlier test's alert that rings on the locked phone counts at once, whatever test it was (\"The alert came.\" at the unlock)", () => {
  assert.strictEqual(r.ae2, CAME);
});

test("check round 15, AF1: after \"No alert yet\" he tries again as told and locks; the first test's slow alert rings on the locked phone, its message lost: \"The alert came.\" at the unlock", () => {
  assert.deepStrictEqual({ late: r.af1Late, order: r.af1Order, has: r.af1Has }, { late: NOTYET, order: ORDER, has: true });
  assert.strictEqual(r.af1, CAME);
});

test("check round 15, AF1's guard: an earlier test's alert shown before this tap (its message lost, its own test done) is no news of this test: the order stands as said", () => {
  assert.strictEqual(r.af1Done, CAME, "the test before, made done by a locked ring");
  assert.strictEqual(r.af1Carried, true, "its number still listened for");
  assert.strictEqual(r.af1Guard, ORDER);
});

test("check round 15: an earlier test's alert set aside in front stays so when the worker's note names it again after a lock; once this test's time has passed it is said", () => {
  assert.strictEqual(r.af1Front, FEW);
  assert.notStrictEqual(r.af1Again, CAME, "the note read again at the unlock is no locked ring");
  assert.ok([FEW, CHECKING, OPEN].includes(r.af1Again), r.af1Again);
  assert.strictEqual(r.af1Time, OPEN);
});

test("check round 15, AF2: the ask's answer lost and the look answering the function's own 503 (its secret not set): the secret's words, nothing awaited, on his iPhone and his Mac", () => {
  assert.deepStrictEqual({ phone: r.af2, wait: r.af2Wait, mac: r.af2Mac }, { phone: SECRET, wait: false, mac: SECRET });
});
