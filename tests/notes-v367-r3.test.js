// v367's check round 3 (the parent folder's checks-v316/v367/findings-r3/R3.txt), each fixed and checked here: a note emptied then Done, its name in
// the bar (R3-1); the exercise named as its card is called now (R3-2); Back and the swipe back when the note is gone (R3-3); no Add Note on a workout
// with nothing in it yet (R3-4). In headless Chrome (notes-v367-r3-probe.mjs, a 402-point phone). Each check fails on round 3's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "notes-v367-r3-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R3-1: a note opened from Coaching, its words all deleted, then Done: its exercise or workout in the bar still opens the workout; Back lands on Notes", () => {
  const r = ok(P(), "donePill");
  for (const k of ["ex", "whole"]) {
    assert.ok(r[k].before, k + ": the bar still names it after Done");
    assert.deepStrictEqual([r[k].on.view, r[k].on.from, r[k].on.note], ["training", "note", false], k + ": the workout opens: " + JSON.stringify(r[k].on));
    assert.deepStrictEqual([r[k].back.view, r[k].back.notes], ["client", true], k + ": Back lands on Notes");
  }
});

test("R3-2: a note's own page names its exercise as the card is called now (a swap, a new name), with the workout's title as it is now; the stored name once the card is gone", () => {
  const r = ok(P(), "names");
  assert.deepStrictEqual(r.renamed, ["Goblet squat", "Lower body"]); assert.strictEqual(r.aria, "Open Goblet squat in its workout");
  assert.deepStrictEqual(r.cardGone, ["Back squat", "Upper body"]);
});

test("R3-3: a workout opened from a note: Back says Note and the swipe back's picture is the note's while it is there; the note gone, both name Notes, where Back lands", () => {
  const r = ok(P(), "goneBack");
  assert.deepStrictEqual([r.kept.label, /\|note\|/.test(r.kept.key)], ["Note", true], JSON.stringify(r.kept));
  assert.deepStrictEqual([r.gone.label, /\|cnotes\|/.test(r.gone.key)], ["Notes", true], JSON.stringify(r.gone));
  assert.deepStrictEqual([r.back.view, r.back.notes], ["client", true]);
});

test("R3-4: no Add Note on a workout with nothing in it yet (one left empty is thrown away); a name or an exercise brings it", () => {
  const r = ok(P(), "empty");
  assert.ok(!r.empty.includes("Add Note"), JSON.stringify(r.empty));
  assert.ok(r.named.includes("Add Note") && r.withExercise.includes("Add Note"), JSON.stringify([r.named, r.withExercise]));
});
