// v398's check round 19 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r19-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each). The first requests after a resume failing with no status is not measured on his iPhone: the stand-ins answer so.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r19-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const CHECKING = "Checking whether the alert came\u2026", CAME = "The alert came.", AGAIN = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before
const pick = (s) => ({ said: s.said, awaited: s.awaited, looks: s.looks, lookVis: s.lookVis });

test("check round 19, AN1: the look sent at the unlock that comes back unanswered (the resume's doing) is sent once more 1.5 s on, never while the phone is locked again: its 503 says the secret is missing or wrong, nothing awaited", () => {
  assert.strictEqual(r.an1early.said, AGAIN, JSON.stringify(r.an1early));
  assert.deepStrictEqual(pick(r.an1), { said: SECRET, awaited: false, looks: 2, lookVis: ["visible", "visible"] }, JSON.stringify(r.an1));
  assert.ok(r.an1gaps.length === 1 && r.an1gaps[0] >= 1450, "the one more goes 1.5 s after the first, when the resume's dead connection is gone: " + JSON.stringify(r.an1gaps));
  assert.strictEqual(r.an1relockSaid, AGAIN, r.an1relockSaid);
  assert.deepStrictEqual(pick(r.an1relock), { said: SECRET, awaited: false, looks: 2, lookVis: ["visible", "visible"] }, JSON.stringify(r.an1relock));
});

test("check round 19, AN1: once for each return, never a loop: every look unanswered (JWT verification left on) costs one look more, then \u201cNo alert yet\u201d as before, and a later return sends none; a look sent more than a moment after its return is not sent again", () => {
  assert.deepStrictEqual(pick(r.an1jwt), { said: NOTYET, awaited: true, looks: 2, lookVis: ["visible", "visible"] }, JSON.stringify(r.an1jwt));
  assert.ok(r.an1jwtGaps.length === 1 && r.an1jwtGaps[0] >= 1450, JSON.stringify(r.an1jwtGaps));
  assert.deepStrictEqual({ said: r.an1jwtLater.said, looks: r.an1jwtLater.looks }, { said: NOTYET, looks: 2 }, JSON.stringify(r.an1jwtLater));
  assert.deepStrictEqual(pick(r.lateLost), { said: NOTYET, awaited: true, looks: 2, lookVis: ["visible", "visible"] }, JSON.stringify(r.lateLost));
});

test("check round 19, AN2: the ask's failure handed over a moment after the unlock, the look it awaits unanswered: the lock's words (\u201cChecking\u2026\u201d, then the look's 503), never \u201cCouldn't reach the push function\u201d; with the right secret and an early look, the order to lock again, then \u201cThe alert came.\u201d", () => {
  assert.strictEqual(r.an2early.said, CHECKING, JSON.stringify(r.an2early));
  assert.deepStrictEqual(pick(r.an2), { said: SECRET, awaited: false, looks: 3, lookVis: ["visible", "visible", "visible"] }, JSON.stringify(r.an2));
  assert.strictEqual(r.an2rightSaid, AGAIN, r.an2rightSaid);
  assert.deepStrictEqual({ said: r.an2right.said, done: r.an2right.done }, { said: CAME, done: true }, JSON.stringify(r.an2right));
});

test("check round 19, AN2's limits: handed over 2 s after the unlock, on a Mac, or after a brief look away (no lock) just before it, the unanswered look is read as on screen, no look owed: the sign-in's read answered, the function is asked once more at once and its 503 names the secret (round 35, KB1; \u201cCouldn't reach the push function\u2026\u201d before); a brief look away during it sends it once more 1.5 s after the return, its 503 then read (round 23, AU6)", () => {
  assert.deepStrictEqual({ said: r.an2late.said, looks: r.an2late.looks }, { said: SECRET, looks: 2 }, JSON.stringify(r.an2late));
  assert.deepStrictEqual({ said: r.an2mac.said, looks: r.an2mac.looks }, { said: SECRET, looks: 2 }, JSON.stringify(r.an2mac));
  assert.deepStrictEqual({ said: r.an2macLater.said, looks: r.an2macLater.looks }, { said: SECRET, looks: 2 }, JSON.stringify(r.an2macLater));
  assert.deepStrictEqual({ said: r.an2brief.said, awaited: r.an2brief.awaited, looks: r.an2brief.looks }, { said: SECRET, awaited: false, looks: 2 }, "a brief look away during the look (sent once more since round 23, AU6): " + JSON.stringify(r.an2brief));
  assert.deepStrictEqual({ said: r.an2briefBefore.said, awaited: r.an2briefBefore.awaited, looks: r.an2briefBefore.looks }, { said: SECRET, awaited: false, looks: 3 }, "a brief look away just before it (the look once more 1.5 s on since round 22, AT3): " + JSON.stringify(r.an2briefBefore));
});
