// v398's check round 29 (27 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r29-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// set to 6 s and 4 s here). A lock or a look away is the page's own visibility, at set times from the tap, or a person who locks only when the
// words say to; the resume's trouble a window from the tap in which every look and sign-in's read fails.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r29-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const CHECKING = "Checking whether the alert came\u2026";
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const SECRET = r.SECRET;
const pick = (s, ...k) => Object.fromEntries(["said", ...k].map((x) => [x, s[x]]));

test("check round 29: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ checking: r.CHECKING, offline: r.OFFLINE }, { checking: CHECKING, offline: OFFLINE });
  assert.ok(/secret|key/i.test(SECRET), "the secret's words: " + SECRET);
});

test("check round 29, EA1: on round 19's AN2 road with the resume's trouble outlasting the read's one more, the look the lock's hedge owes waits 1.5 s in front, clear of the trouble, and names a wrong secret (round 28: sent at once into the trouble, it and its read failed too, and \u201cCouldn't send. Check the connection\u2026\u201d came at the alert's time on a working line)", () => {
  assert.deepStrictEqual(pick(r.ea1["+4300"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.ea1));
  assert.deepStrictEqual(pick(r.ea1["+7000"], "testing", "awaited"), { said: SECRET, testing: false, awaited: false }, JSON.stringify(r.ea1));
  assert.deepStrictEqual(pick(r.ea1["+13500"]), { said: SECRET }, JSON.stringify(r.ea1));
});

test("check round 29, EA1: the same with a person who locks as told: the look owed goes at his return and names the wrong secret", () => {
  assert.deepStrictEqual(pick(r.ea1obey["+4300"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.ea1obey));
  assert.deepStrictEqual(pick(r.ea1obey["+7300"], "awaited", "locks"), { said: SECRET, awaited: false, locks: [4700] }, JSON.stringify(r.ea1obey));
  assert.deepStrictEqual(pick(r.ea1obey["+13500"]), { said: SECRET }, JSON.stringify(r.ea1obey));
});

test("check round 29: a dead line on that road still ends on the connection's words at the alert's time (round 28's stated price)", () => {
  assert.deepStrictEqual(pick(r.ea1dead["+4300"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.ea1dead));
  assert.deepStrictEqual(pick(r.ea1dead["+13500"], "awaited"), { said: OFFLINE, awaited: true }, JSON.stringify(r.ea1dead));
});

test("check round 29, EA2: on round 19's AN2 road a read a brief look away caught in flight, sent again by round 23's rule and failing in the resume's trouble too, counts as the read's one more: the lock's hedge, he locks as told and the alert rings on the locked phone; a wrong secret named by the look the hedge owes (round 28: \u201cCouldn't send. Check the connection\u2026\u201d on a working line)", () => {
  assert.deepStrictEqual(pick(r.ea2["+5400"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.ea2));
  assert.deepStrictEqual(pick(r.ea2["+9000"], "awaited", "locks"), { said: "The alert came.", awaited: false, locks: [5700] }, JSON.stringify(r.ea2));
  assert.deepStrictEqual(pick(r.ea2s["+5400"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.ea2s));
  assert.deepStrictEqual(pick(r.ea2s["+7600"], "awaited"), { said: SECRET, awaited: false }, JSON.stringify(r.ea2s));
});

test("check round 29, EA3: on DA4's road a read a brief look away caught in flight, sent again by round 23's rule, dates the test from the failure's reading as the read's one more does: on a slow way up \u201cLock your iPhone again\u2026\u201d, he locks as told and the alert rings on the locked phone (round 28: dated from the ask, \u201cChecking\u2026\u201d before the function had sent it, he stayed, the alert in front)", () => {
  assert.deepStrictEqual(pick(r.ea3["+7000"], "testing"), { said: AGAIN_IF, testing: false }, JSON.stringify(r.ea3));
  assert.ok(r.ea3["+7000"].sinceAsk >= 4400 && r.ea3["+7000"].sinceAsk < 5200, "dated from the failure's reading: " + JSON.stringify(r.ea3));
  assert.deepStrictEqual(pick(r.ea3["+12500"], "awaited", "locks"), { said: "The alert came.", awaited: false, locks: [7300, 10000] }, JSON.stringify(r.ea3));
});

test("check round 29: the comments say round 29's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("Since round 29 (EA1) the look that hedge owes"), "the block over notifWait says EA1");
  assert.ok(sec.includes("(round 29, EA1: sent at once into it, it and its read failed too"), "and the line that owes it");
  assert.ok(sec.includes("counts as its one more (EA2)."), "the block says EA2");
  assert.ok(sec.includes("round 29, EA2: one a brief look away caught in flight, sent again by round 23's rule, counts as its one more too"), "and the read's line");
  assert.ok(sec.includes("every setup that sends nothing pays it, the setup named on his retry: round 29, EB1"), "and the hedge line's price (EB1)");
});
