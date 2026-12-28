// v398's check round 27 (26 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r27-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 4 s each). A lock or a look away is the page's own visibility, at set times from the tap, or a person who locks only when the
// words say to; the test's own alert the worker's note while the page is away, its message while in front.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r27-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const CHECKING = "Checking whether the alert came\u2026";
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const CAME = "The alert came.";
const OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const SENDING = "Sending\u2026";
const pick = (s, ...k) => Object.fromEntries(["said", "looks", ...k].map((x) => [x, s[x]]));

test("check round 27: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ checking: r.CHECKING, came: r.CAME, open: r.OPEN, offline: r.OFFLINE }, { checking: CHECKING, came: CAME, open: OPEN, offline: OFFLINE });
});

test("check round 27, CB1: on round 19's AN2 road after a short first lock (shorter than the alert's time), the wait's clock stays the failure's reading: back from his lock as told before it, \u201cLock your iPhone again\u2026\u201d, he locks again and the slow alert rings on the locked phone, \u201cThe alert came.\u201d (round 26: the holding lock's clock said \u201cChecking\u2026\u201d there, he stayed, and the alert came with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.cb1r["+6200"], "testing", "locks"), { said: AGAIN_IF, looks: 2, testing: true, locks: [3900] }, JSON.stringify(r.cb1r));
  assert.deepStrictEqual(pick(r.cb1r["+9000"], "awaited", "locks"), { said: CAME, looks: 2, awaited: false, locks: [3900, 6600] }, JSON.stringify(r.cb1r));
});

test("check round 27, CA1: after a first lock longer than the function's time but shorter than the alert's whole time, the failure's clock still: back from his lock as told before it, the order again, he locks again, and an alert whose ask reached the function late in that lock rings on the locked phone (round 26: \u201cChecking\u2026\u201d, he stayed, the alert in front)", () => {
  assert.deepStrictEqual(pick(r.cb1mid["+10200"], "testing", "locks"), { said: AGAIN_IF, looks: 2, testing: true, locks: [7900] }, JSON.stringify(r.cb1mid));
  assert.deepStrictEqual(pick(r.cb1mid["+13000"], "awaited", "locks"), { said: CAME, looks: 2, awaited: false, locks: [7900, 10600] }, JSON.stringify(r.cb1mid));
});

test("check round 27, CB2: on round 19's AN2 road the sign-in's read, sent within a moment of the lock's return and failing with the page in front, goes once more 1.5 s in front: answered, the lock's hedge, dated from the failure's reading since round 28 (DA4); a dead line, the lock's hedge, then the connection's words at the alert's time (round 28, DB2) (round 26: \u201cCouldn't send. Check the connection\u2026\u201d at once, on a working line too)", () => {
  assert.deepStrictEqual(pick(r.cb2r["+3000"], "testing", "reads"), { said: SENDING, looks: 1, testing: true, reads: 1 }, JSON.stringify(r.cb2r));
  assert.deepStrictEqual({ said: r.cb2r["+4600"].said, testing: r.cb2r["+4600"].testing }, { said: AGAIN_IF, testing: false }, "the lock's hedge, dated from the failure's reading since round 28 (DA4): the order before that due: " + JSON.stringify(r.cb2r));
  assert.ok(r.cb2r["+4600"].reads >= 2, "the read sent once more: " + JSON.stringify(r.cb2r));
  assert.deepStrictEqual(pick(r.cb2dead["+4600"], "testing"), { said: AGAIN_IF, looks: 2, testing: false }, "both reads failed: the lock's hedge (round 28, DB2), dated from the failure's reading (DA4), the look it owes at once, its one more 1.5 s on (round 30, FA1): " + JSON.stringify(r.cb2dead));
  assert.deepStrictEqual(pick(r.cb2dead["+7000"], "testing"), { said: OFFLINE, looks: 4, testing: false }, "the look owed, its one more and its read failed too: the connection's words at the alert's time (since round 32, HA1, after one look more, the look owed for his return): " + JSON.stringify(r.cb2dead));
  assert.deepStrictEqual(pick(r.cb2front["+1500"], "testing", "reads"), { said: OFFLINE, looks: 1, testing: false, reads: 1 }, "no lock: the read once, as before: " + JSON.stringify(r.cb2front));
});

test("check round 27: the comments say round 27's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("Since round 27 (CA1, CB1) that holding lock's clock only after a lock"), "the block over notifWait says CA1 and CB1");
  assert.ok(sec.includes("round 27 only after a lock longer than the alert's whole time"), "and the failure's line (since round 28 its history: DA2, DB1)");
  assert.ok(sec.includes("on round 19's AN2 road a read sent within a moment of that lock's return that fails with the page in front, no return since it went, goes once more 1.5 s in front"), "the read's line says CB2 (no return since it went: round 28, DA1)");
});
