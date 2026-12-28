// v398's check round 32 (27 Dec 2026, two reviewers: the newest code, adversarially, and the merge under it; the whole feature end to end).
// The app's side on the real page in headless Chrome (push-v398-r32-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and
// the alert's 5 s of way set to 6 s and 4 s here). A lock or a look away is the page's own visibility, at set times from the tap, or a person
// who locks only when the words say to; the resume's trouble a window in which every look and sign-in's read fails.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r32-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.";
const NOTYET = r.NOTYET, SECRET = r.SECRET;
const pick = (s, ...k) => Object.fromEntries(["said", ...k].map((x) => [x, s[x]]));

test("check round 32: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ offline: r.OFFLINE }, { offline: OFFLINE });
  assert.ok(/^No alert yet\./.test(NOTYET), NOTYET);
  assert.ok(/secret/i.test(SECRET), SECRET);
});

test("check round 32, HA1: the look owed for his next return from a lock, still unsent at the alert's time with the page in front (a fast reader back before the due, then in front), goes then and decides: a wrong secret named, the function there \u201cNo alert yet\u2026\u201d (round 31: no look in that test, \u201cCouldn't send. Check the connection\u2026\u201d at the alert's time on a working line)", () => {
  assert.deepStrictEqual(pick(r.ha1s["+9700"], "locks"), { said: AGAIN_IF, locks: [3500] }, JSON.stringify(r.ha1s));
  assert.deepStrictEqual(pick(r.ha1s["+11600"]), { said: SECRET }, JSON.stringify(r.ha1s));
  assert.deepStrictEqual(pick(r.ha1s["+13000"], "awaited"), { said: SECRET, awaited: false }, JSON.stringify(r.ha1s));
  assert.deepStrictEqual(pick(r.ha1g["+11600"]), { said: NOTYET }, JSON.stringify(r.ha1g));
});

test("check round 32, HA1: the same with short locks as told after his early return: the order kept at each brief return, the secret named at the alert's time (round 31: \u201cCouldn't send\u2026\u201d)", () => {
  assert.deepStrictEqual(pick(r.ha1b["+10500"], "locks"), { said: AGAIN_IF, locks: [3500, 5600, 6900, 8200, 9500] }, JSON.stringify(r.ha1b));
  assert.deepStrictEqual(pick(r.ha1b["+11600"]), { said: SECRET }, JSON.stringify(r.ha1b));
});

test("check round 32: on a dead line the look at the alert's time and its read fail too, the connection's words then, as before; the page away at the alert's time, the verdict waits and his return after the due names the secret, as before", () => {
  assert.deepStrictEqual(pick(r.ha1dead["+11600"]), { said: OFFLINE }, JSON.stringify(r.ha1dead));
  assert.deepStrictEqual(pick(r.ha1away["+12000"], "locks"), { said: AGAIN_IF, locks: [3500, 9500] }, "held while he is away: " + JSON.stringify(r.ha1away));
  assert.deepStrictEqual(pick(r.ha1away["+14200"]), { said: SECRET }, JSON.stringify(r.ha1away));
});

test("check round 32: the comments say round 32's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("w.lookNext && !w.other.length && w.base && (old || Date.now() >= w.base + PUSH_WAIT.lead + PUSH_WAIT.room) && pending(notifSaid)) { w.lookNext = false; w.look = true; w.lookRead = false; w.offline = false;") && sec.includes("lookAlong(w); if (!w.looking) waitCheck(); return; }"), "the look owed goes at the alert's time with the page in front (round 33 adds IB1's words before lookAlong)");
  assert.ok(sec.includes("or at the alert's time with the page in front, before the verdict, when no such return came (round 32, HA1)"), "the block over notifWait says HA1 (round 33 adds IB1 and IA2 after it)");
  assert.ok(sec.includes("(round 32, HA1: a fast reader back before the due with a clear line"), "and the line's own comment");
  assert.ok(mainSrc.includes("so that look decides, their flag reset with them and under any words still waiting, a verdict and its flag kept (round 31, GA2, GB1; since round 32's HA1"), "HA2: the listener's comment says where the flag is reset");
  assert.ok(mainSrc.includes("with no such return by the alert's time, that look goes then with the page in front, before the verdict (round 32, HA1:"), "and the listener's comment says HA1");
  assert.strictEqual(sec.split("owed once more for his next return from a lock once the alert is due (round 31, GB2), or for the alert's time with the page in front (round 32, HA1)").length - 1, 2, "the record's field list and lookAlong's no-status branch say when that look goes (HA2's note)");
});
