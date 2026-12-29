// v398's check round 4 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature as the owner will use it). The
// function's fixes are tested in push-v398.test.js; the app's here, on the real page in headless Chrome (push-v398-r4-probe.mjs, made-up
// people, the app's own stand-ins, each getSubscription and subscribe handing over a new object as a browser does).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r4-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const HINT = "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.";

test("check round 4, H4: the test is sent 5 s after the answer, so a locked phone is what it tests: the app asks for it, and the words say to lock now (on a computer, that it comes)", () => {
  assert.ok(r.queued.log.some((l) => l.includes('"delay":5000')), JSON.stringify(r.queued.log));
  assert.strictEqual(r.queued.said, "Lock your iPhone now: the alert comes in about 5 seconds.");
  assert.strictEqual(r.macQueued.said, "The alert comes in about 5 seconds.");
});

test("check round 4, H5: each setup step its own words (the function's secret, push.sql, the function's code), so he knows which", () => {
  assert.strictEqual(r.secret.said, "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.");
  assert.strictEqual(r.rules.said, "Alerts aren\u2019t set up on the server yet: push.sql hasn\u2019t been run.");
  assert.strictEqual(r.alerts.said, "Alerts aren\u2019t set up on the server yet: alerts.sql hasn\u2019t been run.", "phone alerts, step 2: the rules that send his clients' alerts");
  assert.strictEqual(r.alertsSoon.said, "Wait 5 seconds, then try again.", "...and a second tap within its 5 seconds: no order to lock for an alert that cannot come");
  assert.strictEqual(r.older.said, "The push function holds an older copy: deploy it again with this release\u2019s code.", "one that knows no such test (its 400): a test that comes proves the clients' alerts can");
  assert.strictEqual(r.template.said, "Alerts aren\u2019t set up on the server yet: the push function holds other code.", "the dashboard's template under the name push");
  assert.strictEqual(r.rulesTest.said, "Alerts aren\u2019t set up on the server yet: push.sql hasn\u2019t been run.", "the app's own save finding the rules missing");
});

test("check round 4, G2, H1: an answer lost on the way while the function is there (a look that sends nothing answers) says so: the alert may have gone", () => {
  assert.ok(r.lost.log.includes("look"), JSON.stringify(r.lost.log));
  assert.strictEqual(r.lost.said, "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.", "on a phone with the order to lock (round 10, V3; a computer's words: push-v398-r10)");
});

test("check round 4, H2: push.sql run after a test said it hadn't been: once the address is saved, those words go too", () => {
  assert.deepStrictEqual({ said: r.rulesRun.said, foot: r.rulesRun.foot, saved: r.rulesRun.saved }, { said: HINT, foot: "Get alerts on this iPhone, even when Fiala is closed.", saved: true });
});

test("check round 4, G1: Off while the page's look is saving with push.sql not run: no \"not set up\" words under a switch that is off", () => {
  assert.deepStrictEqual({ checked: r.offDuringLook.checked, foot: r.offDuringLook.foot }, { checked: "false", foot: "Get alerts on this iPhone, even when Fiala is closed." });
});

test("check round 4, G3, H3: on a computer a tab put away during a test never reads as a locked phone", () => {
  assert.strictEqual(r.macHidden.said, "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.");
});
