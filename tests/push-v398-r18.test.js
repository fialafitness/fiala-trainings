// v398's check round 18 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r18-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r18-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const CHECKING = "Checking whether the alert came\u2026", CAME = "The alert came.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";

test("check round 18, AK1, AL1: the look that goes with the lock's words is sent only with the page in front (the ask's answer read while the phone is still locked), and sent again at the next unlock when the lock its own \u201cLock your iPhone again\u201d asked for cut it or held it past its 6 s: its 503 says the secret is missing or wrong, nothing awaited", () => {
  assert.match(r.relockSaid, /^Lock your iPhone again: if it went through, the alert comes in a few seconds\.$/, r.relockSaid);
  for (const [k, looks, vis] of [["stillCut", 1, ["visible"]], ["relockCut", 2, ["visible", "visible"]], ["relockHeld", 2, ["visible", "visible"]]]) {
    const s = r[k];
    assert.deepStrictEqual({ said: s.said, awaited: s.awaited, testing: s.testing, looks: s.looks, lookVis: s.lookVis }, { said: SECRET, awaited: false, testing: false, looks, lookVis: vis }, k + ": " + JSON.stringify(s));
  }
});

test("check round 18, AK2: past the alert's time, \u201cChecking\u2026\u201d stands while the look is out, never \u201cNo alert yet\u2026 turn Allow Notifications off and on\u201d before its 503; with the function there (its 400) \u201cNo alert yet\u201d once the look is back", () => {
  assert.deepStrictEqual({ early: r.flash.early.said, late: r.flash.late.said, awaited: r.flash.late.awaited }, { early: CHECKING, late: SECRET, awaited: false }, JSON.stringify(r.flash));
  assert.deepStrictEqual({ early: r.flashThere.early.said, late: r.flashThere.late.said, awaited: r.flashThere.late.awaited }, { early: CHECKING, late: NOTYET, awaited: true }, JSON.stringify(r.flashThere));
});

test("check round 18, AL2: after a lock of more than five minutes the look's 503 still says the secret is missing or wrong; with the function there the test is settled \u201cNo alert yet\u201d and forgotten (round 9, T1)", () => {
  assert.deepStrictEqual({ said: r.long.said, awaited: r.long.awaited, waiting: r.long.waiting }, { said: SECRET, awaited: false, waiting: false }, JSON.stringify(r.long));
  assert.deepStrictEqual({ said: r.longThere.said, waiting: r.longThere.waiting }, { said: NOTYET, waiting: false }, JSON.stringify(r.longThere));
});

test("check round 18: the alert rung on the locked phone says \u201cThe alert came.\u201d at once, never held for a look; a look with no answer while the page stays in front is sent once more 1.5 s on (round 19, AN1: it went at the unlock), never again", () => {
  assert.deepStrictEqual({ said: r.rang.said, done: r.rang.done }, { said: CAME, done: true }, JSON.stringify(r.rang));
  assert.deepStrictEqual({ said: r.lostOnScreen.said, looks: r.lostOnScreen.looks }, { said: NOTYET, looks: 2 }, JSON.stringify(r.lostOnScreen));
});
