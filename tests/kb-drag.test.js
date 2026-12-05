// v350 (the owner's picks of 5 Dec 2026: "Keep the keyboard up .. swiping down on the keyboard hides it just like apples"), check round 21: the keys put
// away by a drag down the conversation leave it where the finger left it; a long answer's box scrolls its words. Fingers played in kb-drag-probe.mjs.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const R = JSON.parse(execFileSync(process.execPath, [path.join(here, "kb-drag-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
test("a drag down that puts the keys away: the conversation stays where the finger left it, or where iOS coasted it, a finger lifted early or late; a late viewport event moves nothing; the page takes the scroll back there", () => {
  for (const k of ["slowLiftEarly", "shortCoast", "heldThrough", "vvLate"]) {
    const x = R[k]; assert.ok(x.own && x.blurred && x.atNewest > x.placeAtLift, k + ": the keys up at the newest, put away by the drag");
    assert.ok(x.frames.every((v) => v <= x.placeAtLift), k + ": no frame back to the newest"); assert.strictEqual(x.final, x.placeAfterCoast, k); assert.deepStrictEqual(x.pageScroll, [x.placeAfterCoast], k);
  }
});
test("a long answer scrolled in its box: a drag down there scrolls its words and keeps the keys; a box with nothing to scroll puts them away", () => {
  assert.strictEqual(R.boxTextScrolled.kept, true); assert.strictEqual(R.boxShort.kept, false);
});
test("a touch on the conversation that scrolls nothing, while the keys come up: it pauses the ride; at its lift the newest is kept just above the box, and words not at the newest move on without a jump (check round 22)", () => {
  const T = JSON.parse(execFileSync(process.execPath, [path.join(here, "kb-tap-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
  for (const k of ["noTap", "tap60", "tap200"]) { assert.ok(T[k].own, k); assert.strictEqual(T[k].top, T[k].max, k + ": the newest just above the box"); }
  assert.ok(T.freeHold.maxStep < 60 && T.freeHold.end > T.free.s0, "a resting finger lifted: no jump, the words move on"); assert.strictEqual(T.free.end, 336);
});
test("a finger resting past the keys' rise: at its lift the newest is kept; the keys going after he scrolled up to read leave the words where he reads them, a finger on them or not (check round 23)", () => {
  const T = JSON.parse(execFileSync(process.execPath, [path.join(here, "kb-rest-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
  for (const k of ["lift300", "lift560", "lift700", "lift1200"]) { assert.ok(T[k].own, k); assert.strictEqual(T[k].top, T[k].max, k + ": the newest just above the box"); }
  assert.strictEqual(T.readUpThenDone.atNewest, 1584); assert.deepStrictEqual(T.readUpThenDone.frames, [0], "Done: no frame to the newest"); assert.deepStrictEqual(T.readUpThenDone.pageScroll, [0]);
  assert.ok(T.dragAtTop.blurred); assert.deepStrictEqual(T.dragAtTop.frames, [0], "a drag from the top that scrolls nothing: no jump at its lift");
  for (const k of ["ch300lift700", "ch700lift900", "ch700lift1500"]) { assert.ok(T[k].own, k); assert.strictEqual(T[k].top, T[k].max, k + ": another keyboard height under a resting finger: the newest still kept (check round 24)"); }
  assert.strictEqual(T.reRise.top, 0, "the keys back while a finger rests where he scrolled up to read: no jump to the newest at its lift (check round 24)"); assert.deepStrictEqual(T.reRise.frames, [0]);
  const sd = T.sendThenDone; assert.ok(sd.sent === 1 && sd.kept && sd.before < 1000, "the keys up away from the newest, his answer sent, the keys kept");
  assert.deepStrictEqual(sd.gaps, [0], "Send, then Done with no scroll of his: the newest stays just above the box all the way down (check round 25)");
});
