// v398's check round 22 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r22-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each, 4 s each for the queued answer's scenes). JWT verification left on stands as the ask and every look coming back with
// no status while the sign-in's read answers, a dead line as everything failing; a lock or a look away is the page's own visibility, at set
// times from the tap, and the worker's note at a set time an alert shown while the page was away.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r22-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const CHECKING = "Checking whether the alert came\u2026";
const SENDING = "Sending\u2026";
const AGAIN = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const LOST = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.";
const MACLOST = "The answer didn\u2019t come back. If no alert comes in a few seconds, try again.";
const CAME = "The alert came.";
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const pick = (s, ...k) => Object.fromEntries(["said", "looks", ...k].map((x) => [x, s[x]]));

test("check round 22: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ none: r.NONE, offline: r.OFFLINE, notyet: r.NOTYET, checking: r.CHECKING, lost: r.LOST, secret: r.SECRET }, { none: NONE, offline: OFFLINE, notyet: NOTYET, checking: CHECKING, lost: MACLOST, secret: SECRET });
});

test("check round 22, AS1: a slow line's answer cut during a brief look away: nothing sent while away; at the return the lost answer's order at once, the look alongside (sent on screen), its 400 then keeping it, dated from its answer (round 21: \u201cSending\u2026\u201d until the look's round trip, so the alert came with Fiala open); the same cut read on screen still waits for the look first (round 15, AF2); his Mac unchanged", () => {
  assert.deepStrictEqual(pick(r.as1["+1700"]), { said: SENDING, looks: 0 }, JSON.stringify(r.as1));
  assert.deepStrictEqual(pick(r.as1["+2150"], "testing", "lookVis"), { said: LOST, looks: 1, testing: true, lookVis: ["visible"] }, JSON.stringify(r.as1));
  const a = r.as1["+3500"];
  assert.deepStrictEqual(pick(a, "testing", "awaited"), { said: LOST, looks: 1, testing: false, awaited: true }, JSON.stringify(r.as1));
  assert.ok(a.sinceAsk >= 2700, "dated from the look's answer: " + JSON.stringify(a));
  assert.deepStrictEqual(pick(r.as1screen["+1800"], "testing"), { said: SENDING, looks: 1, testing: true }, JSON.stringify(r.as1screen));
  assert.deepStrictEqual(pick(r.as1screen["+3000"]), { said: LOST, looks: 1 }, JSON.stringify(r.as1screen));
  assert.deepStrictEqual(pick(r.as1mac["+2150"]), { said: SENDING, looks: 1 }, JSON.stringify(r.as1mac));
  assert.deepStrictEqual(pick(r.as1mac["+3500"]), { said: MACLOST, looks: 1 }, JSON.stringify(r.as1mac));
});

test("check round 22, AS1's price: with JWT verification left on and the ask's refusal read during a brief look away, the order shows while the look, its one more (AT3) and the sign-in's read are out, then the setup is named, standing", () => {
  assert.deepStrictEqual(pick(r.as1jwt["+1100"], "testing"), { said: LOST, looks: 1, testing: true }, JSON.stringify(r.as1jwt));
  assert.deepStrictEqual(pick(r.as1jwt["+3000"], "testing"), { said: NONE, looks: 3, testing: false }, JSON.stringify(r.as1jwt));
});

test("check round 22, AS2: the right secret, its answer cut by the lock; at the unlock, before the alert is due, the look, its one more and the sign-in's read all fail (the resume's trouble outlasting the one more): the order to lock stands, so locked again as it says, the alert while locked reads \u201cThe alert came.\u201d (round 21 said \u201cCouldn't send\u2026\u201d at once, and the alert came with Fiala open); on a dead line the connection's words come once the alert's time has passed, never \u201c\u2026off and on\u201d", () => {
  assert.deepStrictEqual(pick(r.as2["+2000"]), { said: AGAIN, looks: 0 }, JSON.stringify(r.as2));
  assert.deepStrictEqual(pick(r.as2["+4300"], "lookVis"), { said: AGAIN, looks: 2, lookVis: ["visible", "visible"] }, JSON.stringify(r.as2));
  assert.deepStrictEqual(pick(r.as2["+6500"], "awaited"), { said: CAME, looks: 2, awaited: false }, JSON.stringify(r.as2));
  assert.deepStrictEqual(pick(r.as2dead["+4300"]), { said: AGAIN, looks: 2 }, JSON.stringify(r.as2dead));
  assert.deepStrictEqual(pick(r.as2dead["+5600"], "awaited"), { said: OFFLINE, looks: 3, awaited: true }, "since round 32 (HA1) one look more on a dead line, the look owed for his return sent at the alert's time with the page in front: " + JSON.stringify(r.as2dead));
});

test("check round 22, AS3: a dead line, locked again as the order says while the sign-in's read is out: the read is owed again, sent with a look and its one more at the next return, its failure then naming the connection (round 21: the read spent unsaid, \u201cNo alert yet\u2026 off and on\u201d)", () => {
  assert.deepStrictEqual(pick(r.as3["+6600"]), { said: CHECKING, looks: 3 }, JSON.stringify(r.as3));
  assert.deepStrictEqual(pick(r.as3["+9900"], "lookVis"), { said: OFFLINE, looks: 4, lookVis: ["visible", "visible", "visible", "visible"] }, JSON.stringify(r.as3));
});

test("check round 22, AS4: the queued answer's order read on screen, then a brief look away: \u201cnow\u201d with no count of seconds, never \u201cagain\u201d for a phone never locked; locked as told and back before the alert is due: \u201cagain\u201d (round 10, U4; round 12, Y2)", () => {
  assert.strictEqual(r.as4["+400"].said, "Lock your iPhone now: the alert comes in about 5 seconds.", JSON.stringify(r.as4));
  assert.strictEqual(r.as4["+1300"].said, "Lock your iPhone now: the alert comes in a few seconds.", JSON.stringify(r.as4));
  assert.strictEqual(r.as4lock["+2600"].said, "Lock your iPhone again: the alert comes in a few seconds.", JSON.stringify(r.as4lock));
});

test("check round 22, AS5: the test's record and the comments over it name round 21's read and round 22's fields", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("lookAgain, lookRet, lookRead, offline, hidFrom, other }:"), "the field list names lookRead, offline and hidFrom");
  assert.ok(sec.includes("lookRead: false, offline: false, hidFrom: 0, other: [] }"), "the test's record holds them");
  assert.ok(sec.includes("does the sign-in's read once (round 21, AR2; owed again when"), "the block over notifWait and lookAlong's header say the read");
  assert.ok(sec.includes("in place of \"No alert yet\u2026\", the order to lock standing until then (round 22, AS2)"), "the block says when its failure is said");
});

test("check round 22, AT2: during a slow look, brief looks away never add up to a lock: JWT verification left on, two of 0.8 s and no lock, the setup named, no look owed (round 21: the lock's hedge, then \u201cNo alert yet\u2026 off and on\u201d; since round 23, AU6, the look they may have cut is sent once more 1.5 s after it came back, \u201cSending\u2026\u201d meanwhile); one lock of 1.8 s during it still gives the lock's hedge (round 7, N3; round 13, AA2)", () => {
  assert.deepStrictEqual(pick(r.at2["+3500"], "testing"), { said: SENDING, looks: 1, testing: true }, JSON.stringify(r.at2));
  assert.deepStrictEqual(pick(r.at2["+5200"], "testing", "awaited"), { said: NONE, looks: 3, testing: false, awaited: true }, JSON.stringify(r.at2));
  assert.strictEqual(r.at2lock["+3500"].said, AGAIN, JSON.stringify(r.at2lock));
});

test("check round 22, AT3: a lock shorter than a moment just after the tap, its cut answer read in iOS's grace: the look sent at the very return and lost goes once more 1.5 s on, the page in front, so a wrong secret is named and the right one keeps the lost answer's order (round 21: \u201cCouldn't reach the push function\u2026\u201d, standing); with JWT verification left on, the order meanwhile, then the setup named", () => {
  assert.deepStrictEqual(pick(r.at3["+2000"], "testing"), { said: LOST, looks: 1, testing: true }, JSON.stringify(r.at3));
  assert.deepStrictEqual(pick(r.at3["+3300"], "testing", "awaited", "lookVis"), { said: SECRET, looks: 2, testing: false, awaited: false, lookVis: ["visible", "visible"] }, JSON.stringify(r.at3));
  assert.deepStrictEqual(pick(r.at3right["+3300"], "testing", "awaited"), { said: LOST, looks: 2, testing: false, awaited: true }, JSON.stringify(r.at3right));
  assert.deepStrictEqual(pick(r.at3jwt["+2000"], "testing"), { said: LOST, looks: 1, testing: true }, JSON.stringify(r.at3jwt));
  assert.deepStrictEqual(pick(r.at3jwt["+3500"], "testing"), { said: NONE, looks: 3, testing: false }, JSON.stringify(r.at3jwt));
  assert.deepStrictEqual(pick(r.at3mac["+1500"], "testing"), { said: NONE, looks: 2, testing: false }, "his Mac, no one more: " + JSON.stringify(r.at3mac));
});
