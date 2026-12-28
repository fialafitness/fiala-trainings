// v398's check round 11 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r11-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r11-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const AGAIN = "Lock your iPhone again: the alert comes in a few seconds.", CAME = "The alert came.", CHECK = "Checking whether the alert came\u2026";

test("check round 11, W1, X1: locked during \"Sending…\", the answer read after the lock and back before the alert is due: the order to lock again, not \"Checking…\" (the alert would have come with Fiala open); once it is due, \"Checking…\" as before", () => {
  assert.strictEqual(r.w1Away, AGAIN, "the answer read while still away"); assert.strictEqual(r.w1AwayCame, CAME, "locked again, the alert while locked");
  assert.strictEqual(r.w1Unlock, AGAIN, "the answer read at the unlock");
  assert.strictEqual(r.w1Due, CHECK, "back once it is due");
});

test("check round 11, X2: Back and Notifications again while the alert is awaited: the order to lock stands before it is due (it was wiped for the page's plain words, which never ordered the lock), and once it is due too, no lock (round 23, AU4: it had become \"Checking…\")", () => {
  assert.strictEqual(r.x2Order, "Lock your iPhone now: the alert comes in about 5 seconds.");
  assert.strictEqual(r.x2Again, "Lock your iPhone now: the alert comes in a few seconds.", "back before it is due (with no count of seconds: round 12, Y2)");
  assert.strictEqual(r.x2Due, "Lock your iPhone now: the alert comes in a few seconds.", "back once it is due: no lock, the order stands (round 23, AU4)");
});

test("check round 11, W's note: an answer that is not OK whose words never come ends \"Sending…\" within 3 s, with the setup's words (no wait without an end)", () => {
  assert.deepStrictEqual({ said: r.bodyHang.said, testing: r.bodyHang.testing }, { said: "Alerts aren\u2019t set up on the server yet.", testing: false });
});

test("check round 11, W2: the comments say what the record and a sign-out do now, one trailing comment a line in the section", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  assert.ok(/marked off at Off and at a sign-out/.test(sec) && /or signed out \(round 10, U3\)/.test(sec) && /first at boot's SIGNED_OUT/.test(sec), "the record and the sign-out");
  const two = sec.split("\n").map((l, i) => [i, (l.match(/   \/\/ /g) || []).length]).filter(([, n]) => n > 1);
  assert.deepStrictEqual(two, []);
});
