// v371 (his "Fix it", 10 Dec 2026: three small older things v370's check round 1 found, checks-v316/v370/findings-r1/R1.txt in the parent folder):
// the Goals box grows with its words after a larger Text Size or a turn upright, in his view and in her app (R1-1); the swipe back's picture of a note
// page taken before a Text Size change shows the box as the page lands (R1-3); a note's box measured before its font came in is measured again once
// it has (R1-4); and, from v371's own check round 1, a smaller Text Size's picture too (R1-1) and the font's re-measure in WebKit, which never sends
// "loadingdone" (R1-2). In headless Chrome (v371-probe.mjs, a 402-point phone, each scene on a fresh page). Each but the same-size and the Mac scroll bars' fails on v370 (v370 never moved or measured the picture); R1-1's and R1-2's on round 1's build;
// round 2's (R2-1, R2-2) on round 2's build; round 3's (R3-1) on round 3's; round 4's (R4-1, a Mac's classic scroll bars; R4-2, a half point) on round 4's;
// round 5's (R5-2, a note that fits, then a larger size, on a Mac) on round 5's.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v371-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const whole = (m) => m && m.h >= m.full - 1;

test("Goals open, a larger Text Size chosen (his Goals on a client's card, and hers in her Settings): the box grows with the words, none hidden", () => {
  for (const who of ["coach", "client"]) {
    const { start, bigger } = ok(P(), "goalsSize-" + who);
    assert.ok(start.page === "goals" && start.len > 300 && whole(start), who + ": a long goal, whole before: " + JSON.stringify(start));
    assert.strictEqual(bigger.root, "19.76px", who + ": the larger Text Size reached the app");
    assert.ok(whole(bigger), who + ": whole after: " + JSON.stringify(bigger));
  }
});

test("Goals opened with the phone sideways, then turned upright (both views): the box grows with the words, none hidden", () => {
  for (const who of ["coach", "client"]) {
    const { sideways, upright } = ok(P(), "goalsTurn-" + who);
    assert.ok(sideways.page === "goals" && sideways.w > upright.w && whole(sideways), who + ": " + JSON.stringify(sideways));
    assert.ok(whole(upright), who + ": whole once upright: " + JSON.stringify(upright));
  }
});

test("a larger Text Size on a workout opened from a long note, then the swipe back to the note: under the finger the note's box is already as the page lands (its last lines were cut, then a jump)", () => {
  const { note, workout, mid, landed } = ok(P(), "notePicture");
  assert.ok(note.page === "note" && note.pill && whole(note), "the note read at its end, its workout's pill in the bar: " + JSON.stringify(note));
  assert.strictEqual(workout.view.name, "training", "the workout opened from the note");
  assert.ok(mid && whole(mid), "the picture's box whole under the finger: " + JSON.stringify(mid));
  assert.ok(landed.page === "note" && whole(landed) && Math.abs(landed.bottom - mid.bottom) <= 2, "it lands where the picture had it: " + JSON.stringify([mid, landed]));
});

test("a smaller Text Size there instead (v371's check round 1, R1-1), the note read in its middle and at its end: under the finger the box, its words' end and Delete Note are where the page lands (a gap under the words, then a jump)", () => {
  for (const k of ["notePictureSmallerMid", "notePictureSmallerEnd"]) {
    const { note, mid, landed } = ok(P(), k);
    assert.ok(note.page === "note" && note.pill, k + ": " + JSON.stringify(note));
    assert.ok(mid && landed.page === "note" && whole(landed), k + ": " + JSON.stringify([mid, landed]));
    assert.ok(Math.abs(mid.h - landed.h) <= 2 && Math.abs(mid.bottom - landed.bottom) <= 2 && Math.abs(mid.del - landed.del) <= 2, k + ": the picture as the page lands: " + JSON.stringify([mid, landed]));
  }
});

test("the same with a note holding a link (its words shown, its box hidden), read at its end, and a picture used twice (a swipe begun at a smaller size and let go, the size back, the swipe back): under the finger the words' end and Delete Note are where the page lands (v371's check round 2, R2-1 and R2-2)", () => {
  for (const k of ["notePictureLinkSmallerEnd", "notePictureAgain"]) {
    const { note, cancelled, mid, landed } = ok(P(), k);
    assert.ok(note.page === "note" && note.pill, k + ": " + JSON.stringify(note));
    if (k === "notePictureAgain") assert.deepStrictEqual(cancelled, { view: "training", layer: false }, "the first swipe let go: back on the workout, no picture left up");
    assert.ok(mid && landed.page === "note" && Math.abs(mid.bottom - landed.bottom) <= 2 && Math.abs(mid.del - landed.del) <= 2, k + ": the picture as the page lands: " + JSON.stringify([mid, landed]));
  }
});

test("no Text Size change, at a size whose page ends on a fraction of a point (20), the note read at its end: the picture under the finger is exactly the page as it lands, not moved by a fraction (v371's check round 3, R3-1: it settled up a device pixel as it landed)", () => {
  const { mid, landed } = ok(P(), "notePictureSame20");
  assert.ok(mid && landed.page === "note" && Math.abs(mid.delx - landed.delx) < 0.05, "Delete Note under the finger where it lands: " + JSON.stringify([mid, landed]));
});

test("a page that ends on exactly half a point (a short note with a link, 24 -> 21 px, 3x): the picture's shift lands on the very point the page does (v371's check round 4, R4-2: the engines round the end's half up, so the shift's half goes down; it was a point low)", () => {
  const { mid, landed } = ok(P(), "notePictureHalf");
  assert.ok(mid && landed.page === "note" && Math.abs(mid.delx - landed.delx) < 0.05, "Delete Note under the finger where it lands: " + JSON.stringify([mid, landed]));
});

test("a Mac showing classic scroll bars, no Text Size change, a long note read at its end, the swipe back begun from its workout (two fingers): the picture's note box is the page's own (v371's check round 4, R4-1: measured again with its own scroll bar inside, it came out too tall, blank under the words, then a jump)", () => {
  const { note, workout, mid } = ok(P(), "macScrollBars");
  assert.ok(note && note.bars > 0 && workout.view === "training", "a window showing scroll bars, the note's workout open: " + JSON.stringify([note, workout]));
  assert.ok(mid && Math.abs(mid.h - note.h) <= 1, "the picture's box as the page had it: " + JSON.stringify([note, mid]));
});

test("the same Mac window, a short note that fits it at 17 px, a larger Text Size on its workout, the swipe back: the picture's box is the page's own as it lands (v371's check round 5, R5-2: it came out 35 points short)", () => {
  const { note, mid, landed } = ok(P(), "macFitsBigger");
  assert.ok(note && note.page === "note" && note.bars === 0, "the note fits the window, no scroll bar of the page's own: " + JSON.stringify(note));
  assert.ok(landed && landed.bars > 0, "the page at 24 px shows its own scroll bar (a window with classic scroll bars: round 6, R6-1): " + JSON.stringify(landed));
  assert.ok(mid && landed && landed.page === "note" && Math.abs(mid.h - landed.h) <= 1, "the picture's box as the page lands: " + JSON.stringify([mid, landed]));
});

test("a note's box measured before its font came in: measured again once the font has loaded, none of the words hidden; also in a page made to behave as WebKit, which never sends \"loadingdone\" (v371's check round 1, R1-2)", () => {
  for (const k of ["fontLate", "fontLateWebKit"]) {
    const { before, after } = ok(P(), k);
    assert.ok(whole(before), k + ": measured in the font it had: " + JSON.stringify(before));
    assert.ok(after.full > before.full && whole(after), k + ": the font in, the box grown with the words: " + JSON.stringify(after));
  }
  assert.ok(ok(P(), "fontLateWebKit").after.swallowed >= 1, "the WebKit page really swallowed \"loadingdone\"");
});
