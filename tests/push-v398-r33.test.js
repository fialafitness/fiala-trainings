// v398's check round 33 (27 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real
// page in headless Chrome (push-v398-r33-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way
// set to 6 s and 4 or 6 s here). A lock or a look away is the page's own visibility, at set times from the tap, or a person who locks only
// when the words say to; a line that hangs, a window in which every look and sign-in's read never answers or fails only after a while.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r33-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const OFFLINE = "Couldn\u2019t send. Check the connection and try again.", CHECKING = "Checking whether the alert came\u2026";
const pick = (s, ...k) => Object.fromEntries(["said", ...k].map((x) => [x, s[x]]));

test("check round 33: the page's own words, as these tests read them", () => {
  assert.deepStrictEqual({ offline: r.OFFLINE }, { offline: OFFLINE });
});

test("check round 33, IA1 and IB1: on a line that hangs, the look owed for his return only after the alert's time (the hedge's look, its one more and its read run to their caps) goes then with \u201cChecking\u2026\u201d in place of the order to lock, and the connection's words come once it and its read have failed (round 32: \u201cLock your iPhone again\u2026\u201d stood through it)", () => {
  assert.deepStrictEqual(pick(r.ia1["+24000"], "looks", "reads", "locks"), { said: CHECKING, looks: 3, reads: 1, locks: [] }, JSON.stringify(r.ia1));
  assert.deepStrictEqual(pick(r.ia1["+36000"], "looks", "reads"), { said: OFFLINE, looks: 3, reads: 2 }, JSON.stringify(r.ia1));
});

test("check round 33, IB1: at the alert's time, while the look owed for his return decides, the page says \u201cChecking\u2026\u201d, never the order to lock: on a dead line that hangs a reader who would lock again as told stays, and the true words come once that look and its read have failed (round 32: \u201cLock your iPhone again\u2026\u201d stood, he locked for nothing, the look was cut and owed again)", () => {
  assert.deepStrictEqual(pick(r.ib1["+14000"], "locks"), { said: CHECKING, locks: [3500] }, JSON.stringify(r.ib1));
  assert.deepStrictEqual(pick(r.ib1["+17000"], "locks"), { said: OFFLINE, locks: [3500] }, JSON.stringify(r.ib1));
});

test("check round 33: the comments say round 33's rule", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(sec.includes("w.offline = false; if (/^Lock your |^Already asked a moment ago: lock |^The answer didn\\u2019t come back\\. Lock /.test(notifSaid)) { notifSaid = TW.checking; if (settingsOpen === \"notif\") paintNotif(); } lookAlong(w);"), "IB1: \u201cChecking\u2026\u201d in place of the order while that look decides");
  assert.ok(sec.includes("\"Checking…\" meanwhile in place of an order to lock (round 33, IB1:"), "and the line's comment");
  assert.ok(sec.includes("on a line that hangs, 12 s more, 19.5 s from a brief return where it gets its one more too (round 33, IA1)"), "IA1's price");
  assert.ok(sec.includes("or owed only after the alert's time, the hedge's own look, its one more and its read hanging past it: round 33, IA2)"), "IA2: why the look was unsent");
  assert.ok(sec.includes("were it not sent after all, the verdict at once (a net:"), "IA2: the unsent case a net");
  assert.ok(sec.includes("(round 33, IB1); since round 32 the words that give way above are never said with that look still owed: a net (round 33, IA2)."), "IA2: the block over notifWait");
  assert.ok(sec.includes("and once more with the look owed for his return (round 30, FB1; round 32, HA1; round 33, IA2);"), "IA2: the record's lookRead");
  assert.ok(sec.includes("once more with the look owed for his return: round 30, FB1, round 32, HA1), its failure said at the alert's time (round 22, AS2)"), "IA2: lookAlong's header");
});
