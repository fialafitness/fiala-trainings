// v398's check round 10 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The app's side on the real page
// in headless Chrome (push-v398-r10-probe.mjs, made-up people, the app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r10-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const mainSrc = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const LOCK = "Lock your iPhone now: the alert comes in about 5 seconds.", CAME = "The alert came.", NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";
const SOON = "Already asked a moment ago: lock your iPhone now. If no alert comes, try again in a few seconds.", OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.";

test("check round 10, U1, V2: a test made done by an earlier test's late alert still has its own coming: the next one, a 429 within the pace, listens for it, so his lock as told ends in \"The alert came.\" when it rings", () => {
  const u = r.u1phone;
  assert.deepStrictEqual({ first: u.first, secondHas1: u.secondHas1, late: u.late, third: u.third }, { first: NOTYET, secondHas1: true, late: "Lock your iPhone now: the alert comes in a few seconds.", third: SOON });   // late: the second test's own alert still coming, the first's ends nothing (round 14, AD2)
  assert.deepStrictEqual({ thirdHas2: u.thirdHas2, back: u.back, last: u.last }, { thirdHas2: true, back: CAME, last: CAME });
});

test("check round 10, U1 on his Mac: the same, the second test's own alert heard with the page in front, never \"No alert yet\" after it", () => {
  const u = r.u1mac;
  assert.deepStrictEqual({ first: u.first, late: u.late, third: u.third }, { first: NOTYET, late: CAME, third: "Already asked a moment ago. If no alert comes, try again in a few seconds." });
  assert.deepStrictEqual({ thirdHas2: u.thirdHas2, back: u.back, last: u.last }, { thirdHas2: true, back: CAME, last: CAME });
});

test("check round 10, V2: after a 429 any test alert since its ask counts, even one whose number was heard before (the browser's resend of the first ask queued a second alert)", () => {
  assert.deepStrictEqual({ first: r.v2First, soon: r.v2Soon }, { first: OPEN, soon: SOON });
  assert.deepStrictEqual({ back: r.v2Back, last: r.v2Last }, { back: CAME, last: CAME });
});

test("check round 10, U4, V1: locked as told and back before the alert is due, the order to lock stands (locking again still tests a locked phone), said again with no count of seconds (round 12, Y2); locked again, the alert while locked: \"The alert came.\"", () => {
  assert.strictEqual(r.u4Order, LOCK); assert.strictEqual(r.u4Before, "Lock your iPhone again: the alert comes in a few seconds."); assert.strictEqual(r.u4Came, CAME);
});

test("check round 10, V3: on a phone an answer lost with the function there orders the lock (an alert is likely on its way), and the alert while locked is heard; a computer's words have no lock", () => {
  assert.strictEqual(r.v3Phone, "The answer didn\u2019t come back. Lock your iPhone now: if it went through, the alert comes in a few seconds.");
  assert.strictEqual(r.v3Came, CAME);
  assert.strictEqual(r.v3Mac, "The answer didn\u2019t come back. If no alert comes in a few seconds, try again.");
});

test("check round 10, V4: a 429 just after an ask that sent nothing (\"isn't saved\", then Off and On as it says) orders no lock and awaits nothing", () => {
  assert.strictEqual(r.v4None, "This iPhone isn\u2019t saved for alerts yet. Turn Allow Notifications off and on, then try again.");
  assert.deepStrictEqual({ soon: r.v4Soon, wait: r.v4Wait }, { soon: "Wait 5 seconds, then try again.", wait: null });
});

test("check round 10, U3: a sign-out marks the device's record as being given up, so a later look with the address still here (the next load's, its give-up not answered) gives it up again and never takes it back as his", () => {
  assert.deepStrictEqual({ checked: r.u3Before.checked, saved: r.u3Before.saved }, { checked: "true", saved: true });
  assert.deepStrictEqual({ off: !!(r.u3Mark && r.u3Mark.off), saved: !!(r.u3Mark && r.u3Mark.saved) }, { off: true, saved: false });
  assert.strictEqual(r.u3After.checked, "false"); assert.ok(r.u3After.log.includes("unsubscribe slow"), r.u3After.log.join(" | "));
  assert.ok(!r.u3After.log.some((l) => /push_save/.test(l)), r.u3After.log.join(" | "));
});

test("check round 10, U2: the phone alerts section's comments say what the code does now", () => {
  const sec = mainSrc.slice(mainSrc.indexOf("// ---------- phone alerts (v398) ----------"), mainSrc.indexOf("// ---------- packages: what he sells"));
  const block = sec.slice(sec.indexOf("// Did the test alert come?"), sec.indexOf("const pushAwaiting"));
  assert.ok(/PUSH_WAIT\.room/.test(block) && /settled, then forgotten/.test(block) && /\bleft\b/.test(block) && !/it was asked, and a moment/.test(block), block);
  const twice = sec.split("\n").filter((l) => { const parts = l.split(/\s{2,}\/\/ /); return parts.length > 2 && new Set(parts.slice(1).map((x) => x.trim())).size < parts.length - 1; });
  assert.deepStrictEqual(twice, []);
});
