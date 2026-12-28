// v398's check round 28 (26 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r28-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// set to 6 s and 4 s here). A lock or a look away is the page's own visibility, at set times from the tap, or a person who locks only when the
// words say to; the test's own alert the worker's note while the page is away, its message while in front.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r28-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const CHECKING = "Checking whether the alert came\u2026";
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const CAME = "The alert came.";
const OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const SENDING = "Sending\u2026";
const pick = (s, ...k) => Object.fromEntries(["said", ...k].map((x) => [x, s[x]]));

test("check round 28: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ checking: r.CHECKING, came: r.CAME, open: r.OPEN, offline: r.OFFLINE }, { checking: CHECKING, came: CAME, open: OPEN, offline: OFFLINE });
});

test("check round 28, DA1: on round 19's AN2 road a second lock during the sign-in's read, its failure handed over at his return, is the lock's road: \u201cLock your iPhone again: if it went through\u2026\u201d at once, he locks as told and the alert rings on the locked phone, \u201cThe alert came.\u201d (round 27: the read was sent again 1.5 s in front, \u201cSending\u2026\u201d stood, and the alert came with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.da1["+4700"], "testing", "reads"), { said: SENDING, testing: true, reads: 1 }, JSON.stringify(r.da1));
  assert.deepStrictEqual(pick(r.da1["+5300"], "testing", "reads"), { said: AGAIN_IF, testing: false, reads: 1 }, "the lock's road at once, the read not sent again: " + JSON.stringify(r.da1));
  assert.deepStrictEqual(pick(r.da1["+8000"], "awaited", "locks"), { said: CAME, awaited: false, locks: [5600] }, "he locked as told, the alert rang locked: " + JSON.stringify(r.da1));
});

test("check round 28: round 27's CB2 still: on round 19's AN2 road the sign-in's read sent within a moment of the lock's return, failing with the page in front and no return since, goes once more 1.5 s in front, then the lock's hedge", () => {
  assert.deepStrictEqual(pick(r.da1cb2["+3000"], "testing", "reads"), { said: SENDING, testing: true, reads: 1 }, JSON.stringify(r.da1cb2));
  assert.deepStrictEqual(pick(r.da1cb2["+4600"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.da1cb2));
  assert.ok(r.da1cb2["+4600"].reads >= 2, "the read sent once more: " + JSON.stringify(r.da1cb2));
});

test("check round 28, DA2 and DB1: on round 19's AN2 road after a long first lock (longer than the alert's whole time), no holding lock's clock: back from his lock as told before the alert's time counted from the failure's reading, \u201cLock your iPhone again\u2026\u201d, he locks again and an alert whose ask reached the function late in the long lock rings on the locked phone, \u201cThe alert came.\u201d (rounds 26 and 27: \u201cChecking\u2026\u201d there, he stayed, and the alert came with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.db1["+13200"], "testing", "locks"), { said: AGAIN_IF, testing: true, locks: [10900] }, JSON.stringify(r.db1));
  assert.deepStrictEqual(pick(r.db1["+16000"], "awaited", "locks"), { said: CAME, awaited: false, locks: [10900, 13600] }, JSON.stringify(r.db1));
});

test("check round 28, DB2: on round 19's AN2 road, the sign-in's read and its one more both failing (the resume's trouble a little longer than the one more), the lock's hedge: \u201cLock your iPhone again: if it went through\u2026\u201d, he locks as told and the alert rings on the locked phone (round 27: \u201cCouldn't send. Check the connection\u2026\u201d on a working line, the alert in front); on a dead line the connection's words at the alert's time", () => {
  assert.deepStrictEqual(pick(r.db2["+4300"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.db2));
  assert.ok(r.db2["+4300"].reads >= 2, "the read and its one more: " + JSON.stringify(r.db2));
  assert.deepStrictEqual(pick(r.db2["+7000"], "awaited", "locks"), { said: CAME, awaited: false, locks: [4500] }, JSON.stringify(r.db2));
  assert.deepStrictEqual(pick(r.db2dead["+4300"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.db2dead));
  assert.deepStrictEqual(pick(r.db2dead["+13400"], "testing", "awaited"), { said: OFFLINE, testing: false, awaited: true }, "the look owed and its read failed too: the connection's words at the alert's time (from the failure's reading: DA4), still listened for: " + JSON.stringify(r.db2dead));
});

test("check round 28, DA4: on round 19's AN2 road, once the sign-in's read went once more, the test is dated from the failure's reading, as the wait's: on a slow way up \u201cLock your iPhone again\u2026\u201d where the ask's due had passed, he locks as told and the alert rings on the locked phone, \u201cThe alert came.\u201d (round 27: \u201cChecking\u2026\u201d before the function had sent it, he stayed, and the alert came with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.da4["+6500"], "testing", "locks"), { said: AGAIN_IF, testing: false, locks: [] }, JSON.stringify(r.da4));
  assert.deepStrictEqual(pick(r.da4["+12000"], "awaited", "locks"), { said: CAME, awaited: false, locks: [6800, 9500] }, JSON.stringify(r.da4));
  assert.ok(r.da4["+6500"].sinceAsk >= 4400 && r.da4["+6500"].sinceAsk < 5200, "dated from the failure's reading: " + JSON.stringify(r.da4));
});

test("check round 28: the comments say round 28's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("only when it failed with no return since it went (round 28, DA1: a lock during it is the lock's road)."), "the block over notifWait says DA1");
  assert.ok(sec.includes("that fails with the page in front, no return since it went, goes once more 1.5 s in front"), "and the read's line");
  assert.ok(sec.includes("Since round 28 (DA2, DB1) no holding"), "the block says DA2 and DB1");
  assert.ok(!sec.includes("lockFrom"), "no holding lock's clock left (DA2, DB1)");
  assert.ok(sec.includes("round 27 only after a lock longer than the alert's whole time; round 28, DA2, DB1"), "the failure's line says DA2 and DB1");
  assert.ok(sec.includes("readLost: that read and its one more both failed (round 28, DB2)"), "and readLost");
  assert.ok(sec.includes("readMore: on round 19's AN2 road the sign-in's read sent once more (round 27, CB2), the test then dated from the failure's reading (round 28, DA4)"), "and readMore");
  assert.ok(sec.includes("when the read's one more fails too, the lock's hedge, the connection's words at the alert's time as on the lock's road (DB2); once that"), "the block says DB2");
  assert.ok(sec.includes("read went once more the test is dated from the failure's reading, as the wait (DA4)."), "and DA4");
  assert.ok(sec.includes("and on round 19's AN2 road once the sign-in's read went once more (round 28, DA4"), "the alert's time's line says DA4");
});
