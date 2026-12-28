// v398's check round 20 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r20-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each). The first requests after a resume failing with no status, and a lock cutting a page that iOS still runs, are not
// measured on his iPhone: the stand-ins answer so. Round 21 changed AP1's scenes: the lock's words come once the hide has lasted 1.5 s, and a
// brief look away is judged at its return as on screen (AR3, AR4).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r20-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const CAME = "The alert came.", AGAIN = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before
const pick = (s) => ({ said: s.said, looks: s.looks, awaited: s.awaited });

test("check round 20, AO1: brief looks away are no lock: after one that ended a moment before the ask's failure, 3 s after the lock had ended, or four that add up to 2 s with no lock at all, an unanswered look still names the setup (JWT verification left on), no look owed", () => {
  for (const k of ["ao1brief", "ao1three"]) assert.deepStrictEqual(pick(r[k]), { said: "Sending\u2026", looks: 1, awaited: true }, k + " (sent within a moment of a brief return, the look goes once more 1.5 s on since round 22, AT3): " + JSON.stringify(r[k]));
  for (const k of ["ao1briefLater", "ao1threeLater"]) assert.deepStrictEqual(pick(r[k]), { said: NONE, looks: 3, awaited: true }, k + ": " + JSON.stringify(r[k]));
});

test("check round 20, AO1's guard: a lock that ended 0.8 s before, a brief look away since: the unanswered look is still the lock's (round 19, AN2), the look owed then answers the 503 at once", () => {
  assert.deepStrictEqual({ ...pick(r.ao1near), lookVis: r.ao1near.lookVis }, { said: SECRET, looks: 2, awaited: false, lookVis: ["visible", "visible"] }, JSON.stringify(r.ao1near));
  assert.ok(r.ao1nearGaps.length === 1 && r.ao1nearGaps[0] < 1000, "the look owed went at once, not as a one more 1.5 s on: " + JSON.stringify(r.ao1nearGaps));
});

test("check round 20, AO2: a lock during the test's own first save (Allow's save had failed), the save answered just after the unlock, the ask and the look it awaits unanswered (the resume): the lock's order, then the secret named (or, all set up, \u201cNo alert yet\u201d), never \u201cCouldn't reach the push function\u201d; the save answered 2 s after the unlock: as on screen, the function asked once more at once and the secret named (round 35, KB1; \u201cCouldn't reach the push function\u2026\u201d before)", () => {
  assert.deepStrictEqual(r.ao2unsaved, { saved: false, foot: "Allowed on this iPhone. Not saved on the server yet: it tries again each time Fiala opens." }, JSON.stringify(r.ao2unsaved));
  assert.deepStrictEqual({ ...pick(r.ao2), lookVis: r.ao2.lookVis }, { said: AGAIN, looks: 2, awaited: true, lookVis: ["visible", "visible"] }, JSON.stringify(r.ao2));
  assert.deepStrictEqual(pick(r.ao2Later), { said: SECRET, looks: 2, awaited: false }, JSON.stringify(r.ao2Later));
  assert.deepStrictEqual(pick(r.ao2set), { said: AGAIN, looks: 2, awaited: true }, JSON.stringify(r.ao2set));
  assert.deepStrictEqual(pick(r.ao2setLater), { said: NOTYET, looks: 2, awaited: true }, JSON.stringify(r.ao2setLater));
  for (const k of ["ao2late", "ao2lateLater"]) assert.deepStrictEqual(pick(r[k]), { said: SECRET, looks: 2, awaited: false }, k + ": " + JSON.stringify(r[k]));
});

test("check round 20, AP1: the ask's answer, or the look it awaits, cut while the page still runs in the lock's first moment is the lock's: its words while away, no look sent while locked, at the unlock the look's 503 names the secret; the right secret's early look gets the order to lock again, then \u201cThe alert came.\u201d; a brief look away under way at that moment is judged at its return as on screen since round 21 (AR3, AR4), the setup named, its one look sent then", () => {
  assert.deepStrictEqual(pick(r.ap1hidden), { said: AGAIN, looks: 0, awaited: true }, JSON.stringify(r.ap1hidden));
  assert.deepStrictEqual({ ...pick(r.ap1), lookVis: r.ap1.lookVis }, { said: SECRET, looks: 1, awaited: false, lookVis: ["visible"] }, JSON.stringify(r.ap1));
  assert.strictEqual(r.ap1rightSaid, AGAIN, r.ap1rightSaid);
  assert.deepStrictEqual({ said: r.ap1right.said, done: r.ap1right.done, lookVis: r.ap1right.lookVis }, { said: CAME, done: true, lookVis: ["visible"] }, JSON.stringify(r.ap1right));
  assert.deepStrictEqual(pick(r.ap1bHidden), { said: AGAIN, looks: 1, awaited: true }, JSON.stringify(r.ap1bHidden));
  assert.deepStrictEqual({ ...pick(r.ap1b), lookVis: r.ap1b.lookVis }, { said: SECRET, looks: 2, awaited: false, lookVis: ["visible", "visible"] }, JSON.stringify(r.ap1b));
  assert.deepStrictEqual({ ...pick(r.ap1brief), lookVis: r.ap1brief.lookVis }, { said: NONE, looks: 3, awaited: true, lookVis: ["visible", "visible", "visible"] }, JSON.stringify(r.ap1brief));   // the look once more 1.5 s on since round 22 (AT3)
});
