// Round 29 (lens "saving", verified). The short queue (v324) keeps every waiting record only in the database's device copy, and v327 holds it in a launch whose
// database does not open. Two gaps left: a launch whose database OPENS but whose read of the copy fails took that for "no copy" (every waiting change dropped, the
// server's older copies written over the database's, the bar saying Saved), and the hold outlived a Sign out (the next session on that page kept nothing on the
// device). Each launch its own process (v29-readfail-probe.mjs, built on queue-hold-probe.mjs: the app's own boot, Sign out and Sign in form). Made-up people.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "v29-readfail-probe.mjs"), ...args], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fiala-v29-")), at = (n) => path.join(tmp, n);
const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
const a = run("A", at("a.json"), "350"); for (const n of ["t", "s", "p"]) fs.copyFileSync(at("a.json"), at(n + ".json"));
const rErr = run("B", at("a.json"), "readerr"), rNext = run("B", at("a.json"), "ok");
const tErr = run("B", at("t.json"), "throw"), tNext = run("B", at("t.json"), "ok");
const sOut = run("R", at("s.json"), "error"), sNext = run("B", at("s.json"), "ok");
const p1 = run("B", at("p.json"), "readerrAll"), pOut = run("O", at("p.json"), "readerrAll"), pNext = run("B", at("p.json"), "readerrAll");
const small = run("A", at("m.json"), "3"), mErr = run("B", at("m.json"), "readerr");
fs.rmSync(tmp, { recursive: true, force: true });
const KS = ["waitingInMemory", "queueSlim", "waitingInQueue", "changedInDatabaseCopy", "queueFull", "saysNotSaved", "changedOnServer"];

test("(round 29, F2) a launch whose database opens but cannot read its copy holds a short queue as one with no database: nothing restored or written over, the bar says the device is not saving; the next launch sends all 350 (every change was dropped, the bar saying Saved)", () => {
  assert.deepStrictEqual(pick(a.closed, ["queueSlim", "waitingInQueue", "changedInDatabaseCopy"]), { queueSlim: true, waitingInQueue: 350, changedInDatabaseCopy: 350 }, "the device as the app was closed");
  assert.deepStrictEqual(pick(rErr.after, KS), { waitingInMemory: 0, queueSlim: true, waitingInQueue: 350, changedInDatabaseCopy: 350, queueFull: true, saysNotSaved: true, changedOnServer: 0 }, "the launch whose read failed");
  assert.deepStrictEqual(pick(rNext.after, ["changedOnServer", "waitingInQueue", "queueFull", "saysNotSaved"]), { changedOnServer: 350, waitingInQueue: 0, queueFull: false, saysNotSaved: false }, "the launch after it");
});
test("(round 29, F2) the same when the read itself throws (the database's transaction refused at once)", () => {
  assert.deepStrictEqual(pick(tErr.after, ["queueSlim", "waitingInQueue", "changedInDatabaseCopy", "queueFull", "saysNotSaved"]), { queueSlim: true, waitingInQueue: 350, changedInDatabaseCopy: 350, queueFull: true, saysNotSaved: true });
  assert.deepStrictEqual(pick(tNext.after, ["changedOnServer", "waitingInQueue"]), { changedOnServer: 350, waitingInQueue: 0 });
});
test("(round 29, F2) a failed read with no short queue is a launch as before (no hold: the queue keeps its own records), and a copy that can never be read again holds every launch until Sign out, which stays the way out", () => {
  assert.deepStrictEqual(pick(mErr.after, ["signedIn", "workoutsInMemory", "queueFull", "saysNotSaved"]), { signedIn: true, workoutsInMemory: 3, queueFull: false, saysNotSaved: false }, "no short queue");
  assert.deepStrictEqual(pick(p1.after, ["queueSlim", "waitingInQueue", "queueFull", "saysNotSaved"]), { queueSlim: true, waitingInQueue: 350, queueFull: true, saysNotSaved: true }, "held");
  assert.deepStrictEqual(pick(pOut.after, ["signedIn", "queueSlim", "waitingInQueue"]), { signedIn: false, queueSlim: false, waitingInQueue: 0 }, "Sign out goes through (CLAUDE.md's known limit: the held work goes)");
  assert.deepStrictEqual(pick(pNext.after, ["signedIn", "queueSlim", "queueFull", "saysNotSaved", "workoutsInMemory"]), { signedIn: true, queueSlim: false, queueFull: false, saysNotSaved: false, workoutsInMemory: 350 }, "the next launch saves again");
  assert.strictEqual(small.closed.queueSlim, false);
});
test("(round 29, F1) signed out in a launch that held a short queue and signed in again on the same page: the new session's changes are kept on the device (the hold stayed on: nothing was stored, the bar said \"free up space\", and closing the app lost them)", () => {
  assert.deepStrictEqual(pick(sOut.held, ["queueFull"]), { queueFull: true }, "the launch held the short queue");
  assert.deepStrictEqual(pick(sOut.signedOut, ["signedIn", "queueSlim", "waitingInQueue"]), { signedIn: false, queueSlim: false, waitingInQueue: 0 }, "Sign out took the short queue with it (the known limit)");
  assert.deepStrictEqual(sOut.afterEdits, { waitingInMemory: 3, queueStored: true, waitingInQueue: 3, copyInLocalStorage: true, copyIsWipedMark: false, queueFull: false, status: "Offline · will sync" }, "3 changes with no signal after signing in again");
  assert.deepStrictEqual(pick(sNext.after, ["typedAgainOnScreen", "typedAgainOnServer", "saysNotSaved"]), { typedAgainOnScreen: 3, typedAgainOnServer: 3, saysNotSaved: false }, "the next launch");
});
