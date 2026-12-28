// v398's check round 5 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature as the owner will use it). On Supabase
// the function answers a test before it sends it (round 4's 5 s), so its push service's answer reaches only its logs: the page learns whether
// the alert came from the worker, which notes each test alert's own number as it shows it (sw.js; its test in push-v398.test.js). The app's
// side here, on the real page in headless Chrome (push-v398-r5-probe.mjs, made-up people, the app's own stand-ins).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r5-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const LOCK = "Lock your iPhone now: the alert comes in about 5 seconds.", CAME = "The alert came.", MISSED = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.", OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";   /* MISSED: since round 7 no verdict by the clock, only words true whenever read */

test("check round 5, J1, K1, J2: each test carries its own number; back from the lock the page says whether the alert came, and what to do when it didn't (a dead address no longer loops on \"Lock your iPhone now\")", () => {
  assert.ok(typeof r.id1 === "string" && /^[a-z0-9]{8,30}$/.test(r.id1), r.id1); assert.deepStrictEqual(r.idSent, [r.id1], "the number sent to the function");
  assert.strictEqual(r.queuedWords, LOCK);
  assert.strictEqual(r.came.said, CAME, "the worker noted it: it came");
  assert.strictEqual(r.missed.said, MISSED, "no note after the wait: it didn't");
  assert.strictEqual(r.early.said, "Checking whether the alert came\u2026", "locked as told and back once it is due (the function's 0.2 s here), before the alert's time: no order to lock again, checking (round 9, S2; round 10, U4)"); assert.strictEqual(r.earlyLater.said, MISSED, "then said");
});

test("check round 5: a page left open hears the worker at once (his Mac); another test's number changes nothing; Off forgets the test awaited", () => {
  assert.strictEqual(r.otherId.said, LOCK); assert.strictEqual(r.message.said, OPEN, "an iPhone whose page was in front as it came: no locked phone tested (round 7, P2)");
  assert.strictEqual(r.offWait.checked, "false"); assert.strictEqual(r.offWait.said, "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.");
});

test("the full suite (24 Dec 2026): a sign-out with no alerts allowed on this device waits for nothing (look-v338 timed out behind a 2.5 s wait for the worker)", () => {
  assert.ok(r.plainSignOut < 1000, r.plainSignOut + " ms");
});
