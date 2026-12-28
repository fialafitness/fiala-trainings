// v398's check round 30 (27 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r30-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// set to 6 s and 4 s here). A lock or a look away is the page's own visibility, at set times from the tap, or a person who locks only when the
// words say to; the resume's trouble windows in which every look and sign-in's read fails.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r30-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const SECRET = r.SECRET;
const pick = (s, ...k) => Object.fromEntries(["said", ...k].map((x) => [x, s[x]]));

test("check round 30: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ offline: r.OFFLINE }, { offline: OFFLINE });
  assert.ok(/secret|key/i.test(SECRET), "the secret's words: " + SECRET);
});

test("check round 30, FA1: on round 19's AN2 road, the read and its one more failed in the resume's trouble and the trouble then over, the look the lock's hedge owes goes at once and names a wrong secret before he locks (round 29: it waited 1.5 s, he locked as told, the trouble at his return failed it, its one more and its read, and the alert's time said \u201cCouldn't send. Check the connection\u2026\u201d on a working line)", () => {
  assert.deepStrictEqual(pick(r.fa1["+5700"], "testing", "awaited"), { said: SECRET, testing: false, awaited: false }, JSON.stringify(r.fa1));
  assert.deepStrictEqual(pick(r.fa1["+13000"], "locks"), { said: SECRET, locks: [] }, JSON.stringify(r.fa1));
});

test("check round 30, FA2: the read's one more cut by his second lock during \u201cSending\u2026\u201d: the hedge said while he is away, and at his return the look goes at once and names a wrong secret, no lock more (round 29: it waited 1.5 s more after that return, and he locked again as the order still said)", () => {
  assert.deepStrictEqual(pick(r.fa2["+6900"]), { said: AGAIN_IF }, JSON.stringify(r.fa2));
  assert.deepStrictEqual(pick(r.fa2["+7500"], "awaited"), { said: SECRET, awaited: false }, JSON.stringify(r.fa2));
  assert.deepStrictEqual(pick(r.fa2["+10500"], "locks"), { said: SECRET, locks: [] }, JSON.stringify(r.fa2));
});

test("check round 30, FB1: the hedge's look and its read failed with the page in front while the order to lock again stood (the resume's trouble outlasting them, over before his lock): the look is owed once more for his next return from a lock, which names a wrong secret (before: nothing was owed, \u201cChecking\u2026\u201d, then \u201cCouldn't send. Check the connection\u2026\u201d at the alert's time on a working line); a dead line still ends on the connection's words", () => {
  assert.deepStrictEqual(pick(r.fb1["+8900"]), { said: AGAIN_IF }, JSON.stringify(r.fb1));
  assert.deepStrictEqual(pick(r.fb1["+9500"], "awaited", "locks"), { said: SECRET, awaited: false, locks: [7000] }, JSON.stringify(r.fb1));
  assert.deepStrictEqual(pick(r.fb1["+13000"]), { said: SECRET }, JSON.stringify(r.fb1));
  assert.deepStrictEqual(pick(r.fb1dead["+13000"], "awaited", "locks"), { said: OFFLINE, awaited: true, locks: [7000] }, JSON.stringify(r.fb1dead));
});

test("check round 30, FA3: a test ended during the look's 1.5 s wait sends nothing after it, no sign-in's read either (before: the read went 1.5 s on, from a locked phone too after Off)", () => {
  assert.ok(r.fa3["+4900"].reads >= 2, "the read and its one more went before: " + JSON.stringify(r.fa3));
  assert.strictEqual(r.fa3["+7500"].reads, r.fa3["+4900"].reads, "no read after the wait: " + JSON.stringify(r.fa3));
  assert.strictEqual(r.fa3["+7500"].looks, r.fa3["+4900"].looks, "no look after the wait: " + JSON.stringify(r.fa3));
});

test("check round 30: the comments say round 30's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("Since round 30 (FA1, FA2) that hedge's look goes at once again, counted as one sent at a return"), "the block over notifWait says FA1 and FA2");
  assert.ok(sec.includes("lookMore: the look the lock's hedge owes after the read and its one more both failed on round 19's AN2 road, counted as one sent at a return, its one more 1.5 s on (round 30, FA1, FA2)"), "and the record's field");
  assert.ok(sec.includes("round 30, FA1, FA2: round 29's 1.5 s wait before it handed it to the lock the hedge orders"), "and the line that owes it");
  assert.ok(sec.includes("lookHid: false, dueKept: false, lookMore: false, lookNext: false, nextUsed: false, lookAgain: false"), "the test's record holds lookMore, lookNext and nextUsed");
  assert.ok(sec.includes("lookNext: a look and its read failed with the page in front while the order to lock again stood, owed once more for his next return from a lock") && sec.includes("nextUsed: that done once a test (round 30, FB1)"), "and their description (rounds 31 and 32 add when that look goes: round 33, IA3)");
  assert.ok(sec.includes("next return from a lock, once a test (FB1)"), "the block over notifWait says FB1 (round 31 adds GA1 and GA2 after it)");
  assert.ok(sec.includes("(round 30, FA3: it went 1.5 s on, and from a locked phone after Off)"), "and FA3's guard");
  assert.ok(sec.includes("waited 1.5 s on, or for his next return, before it went;"), "round 29's line in the past, 1.5 s on (FA4)");
});
