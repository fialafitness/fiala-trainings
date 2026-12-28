// v398's check round 26 (26 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r26-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each). JWT verification left on stands as the ask and every look coming back with no status while the sign-in's read
// answers; the resume's trouble as every look sent at an unlock coming back with no status; a lock or a look away is the page's own visibility,
// at set times from the tap, or a person who locks only when the words say to; the worker's note an alert shown while the page was away.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r26-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const LOST = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const CHECKING = "Checking whether the alert came\u2026";
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const CAME = "The alert came.";
const OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";
const pick = (s, ...k) => Object.fromEntries(["said", "looks", ...k].map((x) => [x, s[x]]));

test("check round 26: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ none: r.NONE, secret: r.SECRET, checking: r.CHECKING, notyet: r.NOTYET, came: r.CAME, open: r.OPEN }, { none: NONE, secret: SECRET, checking: CHECKING, notyet: NOTYET, came: CAME, open: OPEN });
});

test("check round 26, BA1: on the lock's road, back from a short lock once the alert is due with \u201cLock your iPhone again\u2026\u201d up and a look owed, the first time the order is kept and the look goes; he locks again as told and the alert rings on the locked phone: \u201cThe alert came.\u201d, settled from the worker's note while still locked, so no look at the unlock (round 25: \u201cChecking\u2026\u201d there, so he stayed, and an alert later than due came with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.ba1r["+4800"], "testing", "awaited"), { said: AGAIN_IF, looks: 2, testing: false, awaited: true }, JSON.stringify(r.ba1r));
  assert.deepStrictEqual(pick(r.ba1r["+6700"], "awaited", "locks"), { said: CAME, looks: 2, awaited: false, locks: [3500, 5300] }, JSON.stringify(r.ba1r));
  assert.deepStrictEqual(pick(r.ba1r["+7600"], "locks"), { said: CAME, looks: 2, locks: [3500, 5300] }, JSON.stringify(r.ba1r));
});

test("check round 26, BA1, JWT verification left on: the order kept at the first such return, \u201cChecking\u2026\u201d at the next (once a test), then \u201cNo alert yet\u2026\u201d, one short lock later than round 25 (round 24: the order for as long as he obeys, no verdict: round 25's AZ2)", () => {
  assert.deepStrictEqual(pick(r.ba1j["+4800"], "testing"), { said: AGAIN_IF, looks: 2, testing: false }, JSON.stringify(r.ba1j));
  assert.deepStrictEqual(pick(r.ba1j["+6700"], "locks"), { said: CHECKING, looks: 3, locks: [3500, 5300] }, JSON.stringify(r.ba1j));
  assert.deepStrictEqual(pick(r.ba1j["+8800"], "awaited", "reads", "locks"), { said: NOTYET, looks: 4, awaited: true, reads: 1, locks: [3500, 5300] }, JSON.stringify(r.ba1j));
});

test("check round 26, BA1: a brief return before the alert is due does not use up the order's one keep: back from a short lock as told before it is due, the order; back from another once it is due, the order kept and the look sent", () => {
  assert.deepStrictEqual(pick(r.ba1early["+2900"], "locks"), { said: AGAIN_IF, looks: 1, locks: [2300] }, JSON.stringify(r.ba1early));
  assert.deepStrictEqual(pick(r.ba1early["+4900"], "testing", "locks"), { said: AGAIN_IF, looks: 2, testing: false, locks: [2300, 3600] }, JSON.stringify(r.ba1early));
});

test("check round 26, BB1: on round 19's AN2 road the look sent at once with the order, cut by his lock as told and failing only after he is back: that return answered at once, \u201cChecking\u2026\u201d once due, and he locks no more; JWT verification named, a wrong secret named (round 25: the order he had just obeyed stood, and he locked again for nothing; round 24 named the secret at that unlock)", () => {
  assert.deepStrictEqual(pick(r.bb1j["+6300"], "testing", "locks"), { said: CHECKING, looks: 2, testing: true, locks: [3900] }, JSON.stringify(r.bb1j));
  assert.deepStrictEqual(pick(r.bb1j["+8000"], "testing", "reads", "locks"), { said: NONE, looks: 4, testing: false, reads: 1, locks: [3900] }, JSON.stringify(r.bb1j));
  assert.deepStrictEqual(pick(r.bb1s["+6300"], "testing", "locks"), { said: CHECKING, looks: 2, testing: true, locks: [3900] }, JSON.stringify(r.bb1s));
  assert.deepStrictEqual(pick(r.bb1s["+8000"], "testing", "locks"), { said: SECRET, looks: 3, testing: false, locks: [3900] }, JSON.stringify(r.bb1s));
});

test("check round 26, BB1: back from that lock before the alert is due, the order again (\u201cagain\u201d, never \u201cnow\u201d); a brief look away cutting that look leaves the order as it was", () => {
  assert.deepStrictEqual(pick(r.bb1early["+6300"], "testing", "locks"), { said: AGAIN_IF, looks: 2, testing: true, locks: [3900] }, JSON.stringify(r.bb1early));
  assert.deepStrictEqual(pick(r.bb1early["+9000"], "testing", "locks"), { said: CHECKING, looks: 2, testing: true, locks: [3900, 6700] }, JSON.stringify(r.bb1early));
  assert.deepStrictEqual(pick(r.bb1brief["+4400"], "testing"), { said: LOST, looks: 2, testing: true }, JSON.stringify(r.bb1brief));
  assert.deepStrictEqual(pick(r.bb1brief["+6300"], "testing", "reads"), { said: NONE, looks: 4, testing: false, reads: 1 }, JSON.stringify(r.bb1brief));
});

test("check round 26, BA2 and BB3, as round 28 left them (DA2, DB1: no holding lock's clock): on round 19's AN2 road after a lock longer than the alert's time, the wait counts the alert's time from the failure's reading, as round 25: back from his lock as told before it, \u201cLock your iPhone again\u2026\u201d, one lock more (the price for a setup that sends nothing), then the setup named", () => {
  assert.deepStrictEqual(pick(r.ba2j["+10200"], "testing", "locks"), { said: AGAIN_IF, looks: 2, testing: true, locks: [7900] }, JSON.stringify(r.ba2j));
  assert.deepStrictEqual(pick(r.ba2j["+12500"], "testing", "locks"), { said: AGAIN_IF, looks: 2, testing: true, locks: [7900, 10600] }, JSON.stringify(r.ba2j));
  assert.deepStrictEqual(pick(r.ba2j["+14500"], "testing", "reads", "locks"), { said: NONE, looks: 4, testing: false, reads: 1, locks: [7900, 10600] }, JSON.stringify(r.ba2j));
  assert.ok(r.ba2j["+14500"].sinceAsk >= 6300 && r.ba2j["+14500"].sinceAsk < 6900, "dated from the failure's reading (round 28, DA2, DB1): " + JSON.stringify(r.ba2j));
});

test("check round 26, BA2: the holding lock's clock is for AN2's road only: after a lock during \u201cSending\u2026\u201d, the ask's failure read on a slow way up well after the unlock keeps round 25's clock from that reading: back from his lock as told before it, the order again", () => {
  assert.deepStrictEqual(pick(r.ba2road["+8300"], "testing", "locks"), { said: AGAIN_IF, looks: 1, testing: true, locks: [5000] }, JSON.stringify(r.ba2road));
});

test("check round 26, BB4: on a slow line the look sent at the wait's first brief return once due, cut by his next short lock as told: \u201cChecking\u2026\u201d at the return after, and the look's 400 keeps it, then \u201cNo alert yet\u2026\u201d (round 25: the 400 said the order to lock again after \u201cChecking\u2026\u201d, round 25's AZ1 flip one lock later, and he locked again)", () => {
  assert.deepStrictEqual(pick(r.bb4["+9000"], "testing", "locks"), { said: CHECKING, looks: 2, testing: true, locks: [1700, 3400, 5100, 6800] }, JSON.stringify(r.bb4));
  assert.deepStrictEqual(pick(r.bb4["+11000"], "testing", "awaited", "locks"), { said: CHECKING, looks: 3, testing: false, awaited: true, locks: [1700, 3400, 5100, 6800] }, JSON.stringify(r.bb4));
  assert.deepStrictEqual(pick(r.bb4["+15500"], "awaited", "locks"), { said: NOTYET, looks: 3, awaited: true, locks: [1700, 3400, 5100, 6800] }, JSON.stringify(r.bb4));
});

test("check round 26: the comments over the test's record say round 26's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("Since round 26 (BA1) the first brief one of those returns keeps that order and"), "the block over notifWait says BA1");
  assert.ok(sec.includes("dueKept: the lock's order to lock again kept at a brief return once the alert was due, once a test (round 26, BA1)"), "and the record's field");
  assert.ok(sec.includes("and when its failure comes only after he is back, that return answered at once as the wait answers one"), "the look loop says BB1");
  assert.ok(sec.includes("on round 19's AN2 road the wait's clock is the holding lock's start and a moment at most (BA2, BB3)"), "the block says BA2");
  assert.ok(!sec.includes("lockFrom"), "no holding lock's clock since round 28 (DA2, DB1)");
  assert.ok(sec.includes("a look's 400 after \u201cChecking\u2026\u201d said in the wait keeps \u201cChecking\u2026\u201d (BB4).") || sec.includes("a look's 400 after \"Checking\u2026\" said in the wait keeps \"Checking\u2026\" (BB4)."), "the block says BB4");
});
