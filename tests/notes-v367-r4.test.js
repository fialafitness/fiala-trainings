// v367's check round 4 (the parent folder's checks-v316/v367/findings-r4/R4.txt), each fixed and checked here: Back to his own side after a reload
// (R4-1), a long note after one with a link shown whole (R4-2), the swipe back's pill named from the page it brings in (R4-3), his rows on Coaching named
// as their workout and exercise are now (R4-4). In headless Chrome: notes-v367-r4-probe.mjs (a phone; its last scene reloads the page) and
// notes-v367-r4-mac-probe.mjs (a Mac window). Each check fails on round 4's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
let phone = null, mac = null;
const P = () => phone || (phone = run("notes-v367-r4-probe.mjs")), M = () => mac || (mac = run("notes-v367-r4-mac-probe.mjs"));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R4-1: after a reload (a release, iOS closing the app), Back from his video's page opened from Videos, and from a workout opened from a note, lands on his own side, where they are listed", () => {
  const r = ok(P(), "reloadSides");
  assert.deepStrictEqual(r.videoNote, [{ so: "cvideos", notesOwn: false, videosOwn: true }], "Videos, Only you");
  assert.deepStrictEqual(r.workoutFromNote.map((x) => x.so), ["note", "cnotes"], "the note, then Notes");
  assert.strictEqual(r.workoutFromNote[1].notesOwn, true, "Notes, Only you");
});

test("R4-2: a long note opened right after a note with a link shows all its words", () => {
  const r = ok(P(), "longAfterLink");
  assert.strictEqual(r.shown, true); assert.ok(r.h >= r.full - 2, "the box as tall as its words: " + JSON.stringify(r));
});

test("R4-3: the swipe back from a workout opened from a note, or from a conversation, brings in that page's exercise in the bar, whatever another page painted there meanwhile", () => {
  for (const k of ["note", "post"]) {
    const r = ok(M(), k);
    assert.strictEqual(r.painted, "Upper body", k + ": Add Note on the workout painted the bar's pill with the workout");
    assert.deepStrictEqual(r.onWorkout, { name: "training", from: k });
    assert.ok(r.incoming.length && r.incoming.every((x) => x === "Back squat"), k + ": " + JSON.stringify(r.incoming));
  }
});

test("R4-4: his notes on Coaching, Notes, Only you are named by their workout and exercise as they are now (as their pages); the stored names once the workout is gone", () => {
  const r = ok(P(), "rowNames");
  assert.ok(r.now.includes("Lower body") && r.now.includes("Goblet squat · Lower body") && !r.now.some((x) => /Upper body|Back squat/.test(x)), JSON.stringify(r.now));
  assert.ok(r.gone.includes("Upper body") && r.gone.includes("Back squat · Upper body"), JSON.stringify(r.gone));
});
