// v367's check round 2 (the parent folder's checks-v316/v367/findings-r2/R2.txt), each fixed and checked here: the note page's pill with the round home
// button up (R2-1), a note emptied on its own page (R2-2), his video that can't go with its reason whole (R2-3), a new whole-workout note's page after a
// reload (R2-4). In headless Chrome (notes-v367-r2-probe.mjs, a 375-point phone). Each check fails on round 2's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "notes-v367-r2-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R2-1: a note's own page on a notification's trail (the round home button up), client with a phone: the pill and its line clear of the home circle, Messages, Done and Back; the circle takes its own taps", () => {
  const r = ok(P(), "home");
  for (const k of ["ex", "whole"]) {
    assert.ok(r[k].barHome && r[k].barMsg && r[k].pill, k + ": the home circle, Messages and the pill up: " + JSON.stringify(r[k]));
    assert.deepStrictEqual(r[k].over, [0, 0, 0, 0, 0], k + ": nothing under another (pill/line against home, Messages, Back): " + JSON.stringify(r[k]));
    assert.strictEqual(r[k].homeHit, true, k);
  }
});

test("R2-2: a note's words all deleted: its name in the bar still opens the workout; after Done the bar keeps the workout or the exercise, and the words typed next make a note there", () => {
  const r = ok(P(), "emptied");
  assert.deepStrictEqual(r.addPill, { view: { name: "training", id: "t1" }, note: false, pill: null }, "Add Note, a letter typed and deleted, the workout's name: back on it");
  assert.deepStrictEqual(r.addDone, { view: { name: "training", id: "t1" }, note: true, pill: "Upper body" }, "and after Done: still on the workout");
  assert.deepStrictEqual(r.addKept, [{ text: "Tired today", workout: "t1", ex: null }], "the next words kept on the workout");
  assert.deepStrictEqual(r.exDone, { view: { name: "training", id: "t1" }, note: true, pill: "Back squat" }, "an exercise's note emptied, Done: the exercise stays in the bar");
  assert.deepStrictEqual(r.exKept, [{ text: "Fresh words on the squat", workout: "t1", ex: "a" }], "the next words kept on that exercise (his ask: the two kinds alike)");
  assert.deepStrictEqual([r.coachPill.view.name, r.coachPill.from, r.coachPill.note, r.coachPill.gone], ["training", "note", false, true], "from Coaching: emptied, its exercise opens the workout");
  assert.deepStrictEqual([r.coachBack.view.name, r.coachBack.page], ["client", true], "and Back lands on Notes, the note being gone");
});

test("R2-3: his video that can't go: its reason and what to do, whole on its row", () => {
  const r = ok(P(), "lost");
  assert.deepStrictEqual(r.map((x) => x.cut), [false, false, false], JSON.stringify(r));
  assert.ok(r.some((x) => /Film a shorter one\.$/.test(x.text)));
});

test("R2-4: Add Note left before its first letter, the page reloaded (a release, iOS closing the app): the note page back on its workout, and the words typed then kept there", () => {
  const r = ok(P(), "reload");
  assert.deepStrictEqual(r.before, { open: "note", workout: "t1", pill: "Upper body" }, "the page remembered with its workout");
  assert.deepStrictEqual(r.after, { view: { name: "training", id: "t1" }, note: true, pill: "Upper body" });
  assert.deepStrictEqual(r.kept, [{ text: "Came back and typed", workout: "t1", ex: null }]);
});
