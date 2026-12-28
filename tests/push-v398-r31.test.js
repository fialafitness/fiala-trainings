// v398's check round 31 (27 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r31-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// set to 6 s and 4 s here). A lock or a look away is the page's own visibility, at set times from the tap, or a person who locks only when the
// words say to; the resume's trouble a window in which every look and sign-in's read fails.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r31-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const NOTYET = r.NOTYET;
const pick = (s, ...k) => Object.fromEntries(["said", ...k].map((x) => [x, s[x]]));

test("check round 31: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ offline: r.OFFLINE }, { offline: OFFLINE });
  assert.ok(/^No alert yet\./.test(NOTYET), NOTYET);
});

test("check round 31, GA1: the look owed once more for his next return from a lock holds the verdict while he is away: a slow reader's lock as told past the alert's time, back, its 400 gives \u201cNo alert yet\u2026\u201d (round 30: \u201cCouldn't send. Check the connection\u2026\u201d said in the lock, which the look's 400 at his return could not take back)", () => {
  assert.deepStrictEqual(pick(r.ga1["+13500"], "locks"), { said: AGAIN_IF, locks: [7000] }, "held while he is away: " + JSON.stringify(r.ga1));
  assert.deepStrictEqual(pick(r.ga1["+15500"], "locks"), { said: NOTYET, locks: [7000] }, JSON.stringify(r.ga1));
});

test("check round 31: back before the alert's time (round 30's FB1 road) \u201cNo alert yet\u2026\u201d at the alert's time as before; a person who never locks gets the verdict at the alert's time, nothing held in front (since round 32, HA1: after the look owed for his return, sent then, the line clear by then: \u201cNo alert yet\u2026\u201d)", () => {
  assert.deepStrictEqual(pick(r.ga1short["+13500"], "locks"), { said: NOTYET, locks: [7000] }, JSON.stringify(r.ga1short));
  assert.deepStrictEqual(pick(r.ga1stay["+13500"], "locks"), { said: NOTYET, locks: [] }, JSON.stringify(r.ga1stay));
});

test("check round 31, GA2 and GB1 (since round 32, HA1, the look owed goes at the alert's time with the page in front, so \u201cNo alert yet\u2026\u201d there, kept through his leave, his return and Back and Notifications again; before it): the connection's words said at the alert's time give way to \u201cChecking\u2026\u201d at his return, the look owed for it decides: its 400, \u201cNo alert yet\u2026\u201d, kept through Back and Notifications again (round 30: that return reset their flag under the connection's words, which stood on a working line, and Back and Notifications again wiped them)", () => {
  assert.deepStrictEqual(pick(r.ga2["+13000"]), { said: NOTYET }, JSON.stringify(r.ga2));
  assert.deepStrictEqual(pick(r.ga2["+18500"]), { said: NOTYET }, JSON.stringify(r.ga2));
  assert.deepStrictEqual(pick(r.ga2["+20500"]), { said: NOTYET }, "kept through Back and Notifications again: " + JSON.stringify(r.ga2));
});

test("check round 31, GA3: a test ended while its look was out sends nothing after the look comes back, the sign-in's read neither (round 30: only a look the wait let go was guarded)", () => {
  assert.strictEqual(r.ga3["+8500"].reads, r.ga3["+6500"].reads, "no read after the look came back: " + JSON.stringify(r.ga3));
  assert.strictEqual(r.ga3["+8500"].looks, r.ga3["+6500"].looks, "no look after it: " + JSON.stringify(r.ga3));
});

test("check round 31, GB2: the look owed for his next return from a lock goes only once the alert is due: back early, the order stands, his short locks as told keep it, and the right secret's slow alert rings on the locked phone (round 30: sent at that early return into the resume's trouble, it stayed owed through his short locks and \u201cChecking\u2026\u201d at the second brief return let the alert come with Fiala open)", () => {
  assert.deepStrictEqual(pick(r.gb2["+9700"]), { said: AGAIN_IF }, JSON.stringify(r.gb2));
  assert.deepStrictEqual(pick(r.gb2["+12500"], "awaited"), { said: "The alert came.", awaited: false }, JSON.stringify(r.gb2));
  assert.ok(r.gb2["+12500"].locks.includes(9500), "he locked as told and it rang locked: " + JSON.stringify(r.gb2));
});

test("check round 31: the comments say round 31's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("const held = !!(w.looking || w.look || (w.lookNext && w.vis === Infinity));"), "the look owed for his return is held while he is away");
  assert.ok(sec.includes("while he is away that look holds the verdict too (round 31, GA1), and the connection's"), "the block over notifWait says GA1");
  assert.ok(sec.includes("so that look decides (GA2, GB1); it goes only at a return once the alert is due (GB2)"), "and GA2, GB1 and GB2 (round 32 adds HA1 after it)");
  assert.ok(mainSrc.includes("w.lookRead = false; if (w.offline && notifSaid === TW.offline) notifSaid = TW.checking; if (pending(notifSaid)) w.offline = false; }"), "the return puts back the waiting words and resets the flag only under them");
  assert.ok(sec.includes("(round 31, GA3: a look cut on its way, not only one the wait let go, still sent the read)"), "and GA3's guard");
});
