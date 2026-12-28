// v398's check round 17 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r17-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r17-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";
const HEDGE = /^Lock your iPhone again: if it went through, the alert comes in a few seconds\.$|^Checking whether the alert came\u2026$/;

test("check round 17, AI1, AJ1: the lock's words said once asked (the ask's answer cut or held by the lock, read at the unlock or while still locked; the ask past its wait; the look itself cut by the lock) send a look, and its 503 says the secret is missing or wrong, nothing awaited, never an order to lock for an alert that cannot come", () => {
  for (const [k, looks] of [["unlock", 1], ["still", 1], ["slow", 1], ["cutLook", 2]]) {
    const s = r[k];
    assert.deepStrictEqual({ said: s.said, awaited: s.awaited, testing: s.testing, looks: s.looks }, { said: SECRET, awaited: false, testing: false, looks }, k + ": " + JSON.stringify(s));
  }
});

test("check round 17, AI1, AJ1: the lock's words come at once, the look alongside, never \u201cSending\u2026\u201d while it is out (with the function set up, a slow line's alert would land with Fiala open); its 503 replaces them a moment later", () => {
  assert.ok(HEDGE.test(r.early.said) && !r.early.testing && r.early.awaited, JSON.stringify(r.early));
  assert.deepStrictEqual({ said: r.late.said, awaited: r.late.awaited }, { said: SECRET, awaited: false }, JSON.stringify(r.late));
});

test("check round 17, AI1, AJ1: the look's 400 (the function there), or no answer to it, keeps the hedged order, the test awaited and dated from the ask as before; a test settled before the 503 comes keeps its words", () => {
  for (const k of ["there", "none", "cutThere"]) {
    const s = r[k];
    assert.ok(HEDGE.test(s.said), k + ": " + JSON.stringify(s));
    assert.deepStrictEqual({ awaited: s.awaited, sinceAsk: s.sinceAsk }, { awaited: true, sinceAsk: 1000 }, k + ": " + JSON.stringify(s));
  }
  assert.deepStrictEqual({ said: r.came.said, done: r.came.done }, { said: OPEN, done: true }, JSON.stringify(r.came));
});
