// v398's check round 24 (26 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r24-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// shortened to 2 s each, 4 s each where named). JWT verification left on stands as the ask and every look coming back with no status while the
// sign-in's read answers; a look cut by a brief look away as one that comes back with no status while the page is away; a lock or a look away
// is the page's own visibility, at set times from the tap; the worker's message an alert heard.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r24-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const NONE = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.";   // each road that ends on it asks the function once more after the sign-in's read since round 35 (KB1): one look more than before
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const CHECKING = "Checking whether the alert came\u2026";
const SENDING = "Sending\u2026";
const LOST = "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.";
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const CAME = "The alert came.";
const OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";
const SECRET = "Alerts aren\u2019t set up on the server yet: the push function\u2019s secret is missing or wrong.";
const QUEUED = "Lock your iPhone now: the alert comes in about 5 seconds.";
const pick = (s, ...k) => Object.fromEntries(["said", "looks", ...k].map((x) => [x, s[x]]));

test("check round 24: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ none: r.NONE, offline: r.OFFLINE, notyet: r.NOTYET, checking: r.CHECKING, secret: r.SECRET, came: r.CAME }, { none: NONE, offline: OFFLINE, notyet: NOTYET, checking: CHECKING, secret: SECRET, came: CAME });
});

test("check round 24, AW1: on round 19's AN2 road (the ask's answer read just after a lock's return) the tap's own look cut by a brief look away gets the lost answer's order at the return and goes again at once: the right secret's order stands at once, the public key is named at once, and one sent at once that comes back unread too gets the one more 1.5 s in front (round 23: \u201cSending\u2026\u201d until the look sent again 1.5 s on came back, so a quick alert came with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.an2r["+3600"], "testing", "awaited", "lookVis"), { said: LOST, looks: 2, testing: false, awaited: true, lookVis: ["visible", "visible"] }, JSON.stringify(r.an2r));
  assert.deepStrictEqual(pick(r.an2r["+5500"], "awaited"), { said: LOST, looks: 2, awaited: true }, JSON.stringify(r.an2r));
  assert.deepStrictEqual(pick(r.an2s["+3600"], "testing", "awaited"), { said: SECRET, looks: 2, testing: false, awaited: false }, JSON.stringify(r.an2s));
  assert.deepStrictEqual(pick(r.an2twice["+4000"], "testing"), { said: LOST, looks: 2, testing: true }, JSON.stringify(r.an2twice));
  assert.deepStrictEqual(pick(r.an2twice["+5500"], "testing", "awaited", "lookVis"), { said: LOST, looks: 3, testing: false, awaited: true, lookVis: ["visible", "visible", "visible"] }, JSON.stringify(r.an2twice));
});

test("check round 24, AW1, JWT verification left on: the order at the return, the look at once and its one more 1.5 s on, the setup named; locking as the order says, \u201cChecking\u2026\u201d at the unlock once the alert is due, the one more 1.5 s later, the setup named (AS1's stated price: the lock made as told)", () => {
  assert.deepStrictEqual(pick(r.an2j["+4000"], "testing"), { said: LOST, looks: 2, testing: true }, JSON.stringify(r.an2j));
  assert.deepStrictEqual(pick(r.an2j["+5500"], "testing"), { said: NONE, looks: 4, testing: false }, JSON.stringify(r.an2j));
  assert.deepStrictEqual(pick(r.an2jl["+8200"], "testing"), { said: CHECKING, looks: 2, testing: true }, JSON.stringify(r.an2jl));
  assert.deepStrictEqual(pick(r.an2jl["+10000"], "testing", "lookVis"), { said: NONE, looks: 4, testing: false, lookVis: ["visible", "visible", "visible", "visible"] }, JSON.stringify(r.an2jl));
});

test("check round 24, AX1: back during the tap's wait to send again with the lost answer's order up, once the alert is due \u201cChecking\u2026\u201d (whatever the hide; since round 25, AY1, after a brief look away only once the first such return has kept the order and sent the look at once), before then after a lock the order again; so one who does as the order says stays in front once it is due, the look goes 1.5 s later and its verdict comes (round 23: the order stood at every return, each return started the 1.5 s again, and one who obeyed never got a verdict while Send did nothing)", () => {
  assert.deepStrictEqual(pick(r.ax1["+1400"], "testing"), { said: LOST, looks: 1, testing: true }, JSON.stringify(r.ax1));
  assert.deepStrictEqual(pick(r.ax1["+6000"], "testing"), { said: CHECKING, looks: 1, testing: true }, JSON.stringify(r.ax1));
  assert.deepStrictEqual(pick(r.ax1["+7600"], "testing", "lookVis"), { said: NONE, looks: 3, testing: false, lookVis: ["visible", "visible", "visible"] }, JSON.stringify(r.ax1));
  assert.deepStrictEqual(pick(r.ax1e["+4000"], "testing"), { said: AGAIN_IF, looks: 1, testing: true }, "back from a lock before the alert is due: " + JSON.stringify(r.ax1e));
  assert.deepStrictEqual(pick(r.ax1e["+6700"], "testing"), { said: CHECKING, looks: 1, testing: true }, JSON.stringify(r.ax1e));
  assert.deepStrictEqual(pick(r.ax1e["+8300"], "testing"), { said: NONE, looks: 3, testing: false }, JSON.stringify(r.ax1e));
  assert.deepStrictEqual(pick(r.ax1s["+2700"], "testing"), { said: LOST, looks: 1, testing: true }, "a short lock before the alert is due keeps the order: " + JSON.stringify(r.ax1s));
  assert.deepStrictEqual(pick(r.ax1s["+4400"], "testing"), { said: LOST, looks: 2, testing: true }, "back once due from a short lock (round 25, AY1): the order kept, the look sent at once: " + JSON.stringify(r.ax1s));
  assert.deepStrictEqual(pick(r.ax1s["+6400"], "testing"), { said: NONE, looks: 4, testing: false }, JSON.stringify(r.ax1s));
});

test("check round 24, AX2: a lock during the tap's wait to send again dates the test from the ask: the look's 400 after it reads as a lost answer read after a lock, \u201cChecking\u2026\u201d, then \u201cNo alert yet\u2026\u201d once the alert's time from the ask has passed, here at once (round 23: the order said again, for an alert that would have rung during that lock, and \u201cNo alert yet\u2026\u201d 4 s later here)", () => {
  assert.deepStrictEqual(pick(r.ax2["+6000"], "testing"), { said: CHECKING, looks: 1, testing: true }, JSON.stringify(r.ax2));
  assert.deepStrictEqual(pick(r.ax2["+8600"], "testing", "awaited"), { said: NOTYET, looks: 2, testing: false, awaited: true }, JSON.stringify(r.ax2));
});

test("check round 24, AW2: the connection's words said at the alert's time in place of \u201cNo alert yet\u2026\u201d stay through Back and Notifications again, as \u201cNo alert yet\u2026\u201d does, and an earlier test's alert then shown with Fiala in front is said (round 23: the page's plain words, the alert never said)", () => {
  assert.strictEqual(r.aw2first["+400"].said, QUEUED, JSON.stringify(r.aw2first));
  assert.strictEqual(r.aw2first["+4600"].said, NOTYET, JSON.stringify(r.aw2first));
  assert.deepStrictEqual(pick(r.aw2["+5600"], "awaited"), { said: OFFLINE, looks: 3, awaited: true }, "since round 32 (HA1) one look more on a dead line, the look owed for his return sent at the alert's time with the page in front: " + JSON.stringify(r.aw2));
  assert.deepStrictEqual(pick(r.aw2["+6900"], "awaited"), { said: OFFLINE, looks: 3, awaited: true }, "since round 32 (HA1) one look more on a dead line, the look owed for his return sent at the alert's time with the page in front: " + JSON.stringify(r.aw2));
  assert.deepStrictEqual(pick(r.aw2["+7600"]), { said: OPEN, looks: 3 }, "since round 32 (HA1) one look more on a dead line, the look owed for his return sent at the alert's time with the page in front: " + JSON.stringify(r.aw2));
});

test("check round 24: the comments over the test's record say round 24's rules", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("On round 19's AN2 road the look cut by a brief look away gets the order at the return and goes again at once (round 24,"), "the block over notifWait says AW1");
  assert.ok(sec.includes("back during the wait to send again with the order up, \"Checking\u2026\" once the alert is due, whatever the hide"), "and AX1's rule");
  assert.ok(sec.includes("through Back and Notifications again, as \"No alert yet\u2026\" is (AW2)."), "and AW2's");
});
