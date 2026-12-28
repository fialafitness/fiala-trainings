// v398's check round 14 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r14-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r14-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());

test("check round 14, AC1: a first save held through a lock of more than five minutes, then the ask on screen: the order to lock (its five minutes count from the ask), never \"No alert yet\" at once, and its alert is heard", () => {
  assert.ok(/Not saved on the server yet/.test(r.ac1Foot), r.ac1Foot);
  assert.deepStrictEqual({ said: r.ac1, wait: r.ac1Wait }, { said: "Lock your iPhone now: the alert comes in about 5 seconds.", wait: true });
  assert.strictEqual(r.ac1Came, "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.");
});

test("check round 14, AC2: a dead line (the ask lost, the look with no answer, a lock during it long over, the sign-in's read failing on screen): the connection's words, never an order to lock nor \"turn Allow Notifications off and on\"", () => {
  assert.strictEqual(r.ac2, "Couldn\u2019t send. Check the connection and try again.");
});

test("check round 14, AD1: a first save the data service refuses (its 503) says the server's words, never \"Check the connection\", and awaits nothing", () => {
  assert.deepStrictEqual({ said: r.ad1, wait: r.ad1Wait }, { said: "The server had a problem just now. Try again in a minute.", wait: false });
});

test("check round 14, AD2: on his iPhone an earlier test's alert ends nothing while this test's own is coming (heard during its \"Sending…\" or after its answer): the order stands, and locked as told its own alert: \"The alert came.\"; on his Mac any alert counts, as before", () => {
  assert.strictEqual(r.ad2Sending, "Lock your iPhone now: the alert comes in about 5 seconds.", "heard during \"Sending…\"");
  assert.strictEqual(r.ad2Came, "The alert came.", "locked as told, its own alert");
  assert.strictEqual(r.ad2After, "Lock your iPhone now: the alert comes in a few seconds.", "heard after its answer");
  assert.strictEqual(r.ad2Mac, "The alert came.", "his Mac");
});
