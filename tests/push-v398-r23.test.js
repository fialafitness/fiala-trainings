// v398's check round 23 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r23-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each, 4 s each for the queued answer's scenes). JWT verification left on stands as the ask and every look coming back with
// no status while the sign-in's read answers; a look cut by a brief look away as one that comes back with no status while the page is away
// (or after its return); a lock or a look away is the page's own visibility, at set times from the tap; the worker's message an alert heard.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r23-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const CHECKING = "Checking whether the alert came\u2026";
const SENDING = "Sending\u2026";
const LOST = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.";
const CAME = "The alert came.";
const OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const QUEUED = "Lock your iPhone now: the alert comes in about 5 seconds.";
const FEW = "Lock your iPhone now: the alert comes in a few seconds.";
const pick = (s, ...k) => Object.fromEntries(["said", "looks", ...k].map((x) => [x, s[x]]));

test("check round 23: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ none: r.NONE, offline: r.OFFLINE, notyet: r.NOTYET, checking: r.CHECKING, secret: r.SECRET, came: r.CAME }, { none: NONE, offline: OFFLINE, notyet: NOTYET, checking: CHECKING, secret: SECRET, came: CAME });
});

test("check round 23, AU1: the alert heard during \u201cSending\u2026\u201d, then a slow answer cut during a brief look away: the came words stand, never the lost answer's order over them (round 22: \u201cLock your iPhone now\u2026\u201d at the return, standing for good)", () => {
  assert.deepStrictEqual(pick(r.au1["+2800"], "testing"), { said: OPEN, looks: 0, testing: false }, JSON.stringify(r.au1));
  assert.strictEqual(r.au1["+4300"].said, OPEN, JSON.stringify(r.au1));
  assert.deepStrictEqual(pick(r.au1["+6500"], "awaited"), { said: OPEN, looks: r.au1["+6500"].looks, awaited: false }, JSON.stringify(r.au1));
  assert.strictEqual(r.au1b["+4300"].said, CAME, JSON.stringify(r.au1b));
  assert.deepStrictEqual(pick(r.au1b["+6500"], "awaited"), { said: CAME, looks: r.au1b["+6500"].looks, awaited: false }, JSON.stringify(r.au1b));
});

test("check round 23, AU6: the tap's own look cut by a brief look away is sent once more 1.5 s after the return, the page in front: its 400 keeps the lost answer's order, its 503 names the secret (round 22: \u201cCouldn't reach the push function\u2026\u201d at the return); cut again, sent again; the page in front throughout, its silence is read as on screen: the function asked once more at once, its 400 the lost answer's order (round 35, KB1; \u201cCouldn't reach the push function\u2026\u201d before)", () => {
  assert.deepStrictEqual(pick(r.au6["+2500"], "testing"), { said: SENDING, looks: 1, testing: true }, JSON.stringify(r.au6));
  assert.deepStrictEqual(pick(r.au6["+4000"], "testing", "awaited", "lookVis"), { said: LOST, looks: 2, testing: false, awaited: true, lookVis: ["visible", "visible"] }, JSON.stringify(r.au6));
  assert.deepStrictEqual(pick(r.au6s["+4000"], "awaited"), { said: SECRET, looks: 2, awaited: false }, JSON.stringify(r.au6s));
  assert.deepStrictEqual(pick(r.au6c["+2500"], "testing"), { said: LOST, looks: 2, testing: false }, JSON.stringify(r.au6c));
  assert.deepStrictEqual(pick(r.au6twice["+4600"], "testing"), { said: SENDING, looks: 2, testing: true }, JSON.stringify(r.au6twice));
  assert.deepStrictEqual(pick(r.au6twice["+6200"], "testing", "lookVis"), { said: LOST, looks: 3, testing: false, lookVis: ["visible", "visible", "visible"] }, JSON.stringify(r.au6twice));
});

test("check round 23, AU2 and AV2: on AT3's road a second short hide across the end of the one more's 1.5 s keeps the order (\u201cSending\u2026\u201d) through it (since round 25, AY1: its return, the alert due by then, keeps the order and sends the one more at once; round 24 said \u201cChecking\u2026\u201d there) and otherwise sends the one more 1.5 s after its return: the public key named, the right secret's order kept (round 22: no one more, \u201cCouldn't reach the push function\u2026\u201d standing)", () => {
  assert.deepStrictEqual(pick(r.au2["+2000"], "testing"), { said: LOST, looks: 1, testing: true }, JSON.stringify(r.au2));
  assert.deepStrictEqual(pick(r.au2["+4000"], "testing"), { said: SECRET, looks: 2, testing: false }, "back once the alert is due, the one more sent at that return (round 25, AY1; round 24: \u201cChecking\u2026\u201d): " + JSON.stringify(r.au2));
  assert.deepStrictEqual(pick(r.au2["+5500"], "testing", "awaited", "lookVis"), { said: SECRET, looks: 2, testing: false, awaited: false, lookVis: ["visible", "visible"] }, JSON.stringify(r.au2));
  assert.deepStrictEqual(pick(r.au2r["+5500"], "testing", "awaited"), { said: LOST, looks: 2, testing: false, awaited: true }, JSON.stringify(r.au2r));
});

test("check round 23, AU3 and AV1: JWT verification left on, a lock begun during the one more's 1.5 s, after the look's refusal was read on screen, is no cut of it: \u201cSending\u2026\u201d through the lock, the one more 1.5 s after the unlock, the setup named (round 22: the lock's hedge, then \u201cNo alert yet\u2026 off and on\u201d); no lock, named 1.5 s on, as before", () => {
  assert.deepStrictEqual(pick(r.au3["+3000"], "testing"), { said: SENDING, looks: 1, testing: true }, JSON.stringify(r.au3));
  assert.deepStrictEqual(pick(r.au3["+8000"], "testing", "lookVis"), { said: NONE, looks: 3, testing: false, lookVis: ["visible", "visible", "visible"] }, JSON.stringify(r.au3));
  assert.deepStrictEqual(pick(r.au3c["+3000"], "testing"), { said: NONE, looks: 3, testing: false }, JSON.stringify(r.au3c));
  assert.deepStrictEqual(pick(r.av1["+3000"], "testing"), { said: LOST, looks: 1, testing: true }, "AV1's own road, the lost answer's order during the lock: " + JSON.stringify(r.av1));
  assert.deepStrictEqual(pick(r.av1["+8500"], "testing"), { said: NONE, looks: 3, testing: false }, JSON.stringify(r.av1));
});

test("check round 23, AU4: once the alert is due, a brief look away or Back and Notifications again keeps the order to lock, said with no count of seconds (round 22: \u201cChecking\u2026\u201d for a phone never locked); locked as told: \u201cChecking\u2026\u201d, as before (round 9, S2)", () => {
  assert.strictEqual(r.au4["+400"].said, QUEUED, JSON.stringify(r.au4));
  assert.strictEqual(r.au4["+5400"].said, FEW, JSON.stringify(r.au4));
  assert.strictEqual(r.au4n["+5400"].said, FEW, JSON.stringify(r.au4n));
  assert.strictEqual(r.au4l["+6600"].said, CHECKING, JSON.stringify(r.au4l));
});

test("check round 23, the read sent again (as AU6): JWT verification left on, the sign-in's read cut by a brief look away is sent again 1.5 s after the return, the setup named (round 22: \u201cCouldn't send\u2026\u201d, standing)", () => {
  assert.deepStrictEqual(pick(r.read2["+2200"], "testing", "reads"), { said: SENDING, looks: 1, testing: true, reads: 1 }, JSON.stringify(r.read2));
  assert.deepStrictEqual(pick(r.read2["+3500"], "testing", "reads"), { said: NONE, looks: 2, testing: false, reads: 2 }, JSON.stringify(r.read2));
});

test("check round 23: round 19's AN2 rule (a look sent within a moment of a lock's return, unanswered, is the lock's) only for a look not sent again: cut by a brief look away and sent again (since round 24, AW1: at once, the lost answer's order said, then once more 1.5 s in front), its silence is read as on screen, never the lock's hedge: the function asked once more at once, its 400 the lost answer's order (round 35, KB1; the setup named before)", () => {
  assert.deepStrictEqual(pick(r.an2more["+5500"], "testing"), { said: LOST, looks: 4, testing: false }, JSON.stringify(r.an2more));
});

test("check round 23, AV3: an earlier test's alert shown with Fiala in front after the connection's words at the alert's time (round 22, AS2) is said at once, as after \u201cNo alert yet\u2026\u201d (round 16, AG3): \u201cThe alert came while Fiala was open\u2026\u201d (round 22: set aside under \u201cCouldn't send\u2026\u201d, never said)", () => {
  assert.strictEqual(r.av3first["+4600"].said, NOTYET, JSON.stringify(r.av3first));
  assert.deepStrictEqual(pick(r.av3["+5600"], "awaited"), { said: OFFLINE, looks: 3, awaited: true }, "since round 32 (HA1) one look more on a dead line, the look owed for his return sent at the alert's time with the page in front: " + JSON.stringify(r.av3));
  assert.deepStrictEqual(pick(r.av3["+6300"]), { said: OPEN, looks: 3 }, "since round 32 (HA1) one look more on a dead line, the look owed for his return sent at the alert's time with the page in front: " + JSON.stringify(r.av3));
});

test("check round 23: the comments over the test's record say round 23's rules", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("The tap's own look and its sign-in's read, unread after a brief look away during them, go again once the page has been in front 1.5 s"), "the block over notifWait says the look and the read sent again");
  assert.ok(sec.includes("the order is never said over \"The alert came.\" (AU1); \"Checking\u2026\" only"), "and AU1's and AU4's rules");
});
