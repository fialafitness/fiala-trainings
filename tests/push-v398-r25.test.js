// v398's check round 25 (26 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r25-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each, 4 s each where named). JWT verification left on stands as the ask and every look coming back with no status while the
// sign-in's read answers; a look cut by a brief look away or a lock as one that comes back with no status while the page is away; a lock or a
// look away is the page's own visibility, at set times from the tap; the worker's note an alert shown while the page was away.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r25-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const CHECKING = "Checking whether the alert came\u2026";
const LOST = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.";
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const CAME = "The alert came.";
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const pick = (s, ...k) => Object.fromEntries(["said", "looks", ...k].map((x) => [x, s[x]]));

test("check round 25: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ none: r.NONE, offline: r.OFFLINE, notyet: r.NOTYET, checking: r.CHECKING, secret: r.SECRET, came: r.CAME }, { none: NONE, offline: OFFLINE, notyet: NOTYET, checking: CHECKING, secret: SECRET, came: CAME });
});

test("check round 25, AY1 and AZ1: back from a brief look away during the tap's wait to send again, the lost answer's order up and the alert due, the order is kept and the look goes at once: its 400 ends the test on the order, dated from that reading (round 24: \u201cChecking\u2026\u201d, then the look's 400 1.5 s later said the order again, and an alert later than due came with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.ay1r["+4300"], "testing", "awaited", "lookVis"), { said: LOST, looks: 2, testing: false, awaited: true, lookVis: ["visible", "visible"] }, JSON.stringify(r.ay1r));
  assert.ok(r.ay1r["+4300"].sinceAsk >= 4000 && r.ay1r["+4300"].sinceAsk < 4300, "dated from the look's reading at that return: " + JSON.stringify(r.ay1r));
  assert.deepStrictEqual(pick(r.ay1r["+6000"], "awaited"), { said: LOST, looks: 2, awaited: true }, JSON.stringify(r.ay1r));
});

test("check round 25, AY1, JWT verification left on: the look sent at that return comes back unread too, its one more goes 1.5 s in front, \u201cChecking\u2026\u201d at a brief return during it (the look at once only once a test), the setup named; the sign-in's read still waits 1.5 s in front", () => {
  assert.deepStrictEqual(pick(r.ay1j["+4300"], "testing"), { said: LOST, looks: 2, testing: true }, JSON.stringify(r.ay1j));
  assert.deepStrictEqual(pick(r.ay1j["+5600"], "testing"), { said: CHECKING, looks: 2, testing: true }, "a second brief return once due: " + JSON.stringify(r.ay1j));
  assert.deepStrictEqual(pick(r.ay1j["+7500"], "testing", "lookVis"), { said: NONE, looks: 4, testing: false, lookVis: ["visible", "visible", "visible", "visible"] }, JSON.stringify(r.ay1j));
  assert.deepStrictEqual(pick(r.ay1read["+4300"], "testing", "reads"), { said: CHECKING, looks: 2, testing: true, reads: 1 }, "the read's wait: " + JSON.stringify(r.ay1read));
  assert.deepStrictEqual(pick(r.ay1read["+6000"], "testing", "reads"), { said: NONE, looks: 3, testing: false, reads: 2 }, JSON.stringify(r.ay1read));
});

test("check round 25, AY2 and AZ3: on round 19's AN2 road a lock as the order says that cuts the look sent at once holds the tap's wait: \u201cChecking\u2026\u201d at the unlock (the alert due), the look 1.5 s on, JWT verification named, no read sent into the lock (round 24: the lock's road, \u201cNo alert yet\u2026 turn Allow Notifications off and on.\u201d); the right secret's alert during that lock: \u201cThe alert came.\u201d", () => {
  assert.deepStrictEqual(pick(r.ay2j["+8200"], "testing", "reads"), { said: CHECKING, looks: 2, testing: true, reads: 0 }, JSON.stringify(r.ay2j));
  assert.deepStrictEqual(pick(r.ay2j["+10000"], "testing", "reads", "lookVis"), { said: NONE, looks: 4, testing: false, reads: 1, lookVis: ["visible", "visible", "visible", "visible"] }, JSON.stringify(r.ay2j));
  assert.deepStrictEqual(pick(r.ay2r["+8400"], "testing", "awaited"), { said: CAME, looks: 2, testing: false, awaited: false }, JSON.stringify(r.ay2r));
  assert.deepStrictEqual(pick(r.ay2late["+6000"], "testing"), { said: AGAIN_IF, looks: 2, testing: true }, "the look sent at once unread after a lock already ended: the wait holds, that return answered at once (round 26, BB1), the order again before the alert's time from the failure's reading (round 27, CB1): " + JSON.stringify(r.ay2late));
  assert.deepStrictEqual(pick(r.ay2late["+7600"], "testing", "reads"), { said: CHECKING, looks: 3, testing: false, reads: 0 }, "its 400 read as after a lock, dated from the failure's reading (round 27, CB1: after a short lock no holding lock's clock): " + JSON.stringify(r.ay2late));
  assert.ok(r.ay2late["+7600"].sinceAsk >= 2400 && r.ay2late["+7600"].sinceAsk < 2800, JSON.stringify(r.ay2late));
});

test("check round 25, AY3: the tap's wait counts the alert's time from when the ask's failure was handed over, if later than the ask's own second: on a slow way up, back from a lock as told before that time, the order again; the look's 400 dated from it, \u201cNo alert yet\u2026\u201d only after it (round 24: from the ask, \u201cChecking\u2026\u201d at the unlock, before the alert could come)", () => {
  assert.deepStrictEqual(pick(r.ay3["+5500"], "testing"), { said: AGAIN_IF, looks: 1, testing: true }, JSON.stringify(r.ay3));
  assert.deepStrictEqual(pick(r.ay3["+7200"], "testing", "awaited"), { said: LOST, looks: 2, testing: false, awaited: true }, JSON.stringify(r.ay3));
  assert.ok(r.ay3["+7200"].sinceAsk >= 2900 && r.ay3["+7200"].sinceAsk < 3400, "dated from the failure's reading: " + JSON.stringify(r.ay3));
  assert.deepStrictEqual(pick(r.ay3["+9600"], "awaited"), { said: LOST, looks: 2, awaited: true }, JSON.stringify(r.ay3));
});

test("check round 25, AZ2: on the lock's road, the look owed unanswered (JWT verification left on), back from a brief look away once the alert is due with the order to lock again up and a look still owed: since round 26 (BA1) the first such return keeps the order and sends the look, its one more 1.5 s in front, then \u201cNo alert yet\u2026\u201d (round 26's test has \u201cChecking\u2026\u201d at the next such return; round 24: the order stood, the look's one more re-armed at every return, no verdict for one who locks as told and looks again within a moment); the look answered, the order kept", () => {
  assert.deepStrictEqual(pick(r.az2["+4800"], "testing"), { said: AGAIN_IF, looks: 2, testing: false }, "the first such return keeps the order (round 26, BA1): " + JSON.stringify(r.az2));
  assert.deepStrictEqual(pick(r.az2["+6500"], "awaited"), { said: NOTYET, looks: 3, awaited: true }, JSON.stringify(r.az2));
  assert.deepStrictEqual(pick(r.az2r["+4800"], "testing"), { said: AGAIN_IF, looks: 1, testing: false }, "nothing owed: " + JSON.stringify(r.az2r));
});

test("check round 25: the comments over the test's record say round 25's rules", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("In the look's wait the first brief return once due keeps the order and"), "the block over notifWait says AY1");
  assert.ok(sec.includes("a lock during a look sent at once holds the wait"), "and AY2's rule");
  assert.ok(sec.includes("the wait's clock runs from the failure's reading (AY3)"), "and AY3's");
  assert.ok(sec.includes("order to lock again is up and a look is still owed or out (AZ2)."), "and AZ2's (owed or out: round 27, CA2)");
});
