// v380 (his "look if those are still issues and if so fix it", 14 Dec 2026: the re-check on v379 of four older swipe-back quirks from v371's check rounds, checks-v316/v380/recheck/RC.txt in the parent
// folder): O-2, a Coaching page (About, Notes) brought back through another client's message banner landed at its top under a scrolled picture;
// O-4, a failed save's banner that came up between leaving a page and the swipe back put the page 75 points below its picture; O-5, on a Mac
// showing classic scroll bars the note's and Goals' boxes came out taller than their words (blank under them); O-6, About taken where it fitted,
// a larger Text Size, the trip back: its rows landed lower than the picture showed them. In headless Chrome (older-v380-probe.mjs, each scene on a
// fresh page; the Mac scenes style their scroll bars, 15 points, so they take their room whatever this Mac's mouse). Each check fails on v379
// (17a6841) and passes on v380.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "older-v380-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;

test("O-2: Coaching's About (a client's goals and Health & Safety filled in, a phone's size) and Notes (Only you, 20 notes) read at their end, another client's message opened (Show Conversation), back to that client's page, the swipe back: under the finger the page is where it lands, scrolled as it was left (it landed at its top: About 724 points, Notes 969)", () => {
  for (const [k, page, rows] of [["o2About", "about", ["week", "goals", "limits", "emergency", "doctor"]], ["o2Notes", "cnotes", ["last"]]]) {
    const { left, conv, other, mid, landed } = ok(P(), k);
    assert.ok(left.page === page && left.view === "client/c1" && left.y > 300, k + ": read scrolled down: " + JSON.stringify(left));
    assert.ok(conv.page === "post" && conv.view === "client/c2" && other.page === "" && other.view === "client/c2", k + ": the other client's conversation, then her page: " + JSON.stringify([conv, other]));
    assert.ok(mid && rows.every((r) => mid[r] != null), k + ": the page's picture under the finger: " + JSON.stringify(mid));
    assert.ok(landed.page === page && landed.view === "client/c1", k + ": back on the page left: " + JSON.stringify(landed));
    for (const r of rows) assert.ok(near(mid[r], landed[r]), k + ": " + r + " under the finger where it lands: " + JSON.stringify([mid, landed]));
  }
});

test("O-4: a long note read in its middle, its workout opened from the bar's pill, a save the server refuses there (the banner comes), the swipe back: Delete Note under the finger where the page lands, the banner in the picture too (it was 75 points higher, the banner and its room appearing as the finger let go)", () => {
  const { note, workout, mid, landed } = ok(P(), "o4Note");
  assert.ok(note.page === "note" && note.y > 300, "the note read in its middle: " + JSON.stringify(note));
  assert.ok(workout.view === "training" && workout.banner === true, "its workout, the failed save's banner up: " + JSON.stringify(workout));
  assert.ok(mid && mid.del != null && landed.page === "note" && landed.banner != null, "the picture, and the note landed with the banner over it: " + JSON.stringify([mid, landed]));
  assert.ok(near(mid.del, landed.del), "Delete Note under the finger where it lands: " + JSON.stringify([mid, landed]));
});

test("O-5: a Mac showing classic scroll bars, a 1280-point window with a 40-line note, and his card's Goals (a 478-character goal) in a 402-point one: each box is as tall as its words, no blank under them and none hidden (the box measured with its own bar inside came out 74 and 24 points too tall)", () => {
  for (const [k, page] of [["o5Wide", "note"], ["o5Goals", "goals"]]) {
    const { barw, box } = ok(P(), k);
    assert.strictEqual(barw, 15, k + ": the window's scroll bars take their room (styled, whatever this Mac's mouse)");
    assert.ok(box && box.page === page && box.len > 400, k + ": the page open with its words: " + JSON.stringify(box));
    assert.ok(box.full <= box.h + 1, k + ": none of the words hidden: " + JSON.stringify(box));
    assert.ok(near(box.h, box.need), k + ": the box as tall as its words: " + JSON.stringify(box));
  }
});

test("O-6: a Mac showing classic scroll bars, About fitting the window at 17 px, another client's message opened, a larger Text Size (21) on that client's page, the swipe back: About lands with its own scroll bar and its rows are where the picture shows them (its words wrapped narrower as it landed: Emergency 100 points lower)", () => {
  const { barw, left, root, mid, landed } = ok(P(), "o6About");
  assert.strictEqual(barw, 15, "the window's scroll bars take their room (styled, whatever this Mac's mouse)");
  assert.ok(left.page === "about" && left.y === 0 && left.bars === 0, "About fits the window at 17 px, no scroll bar of its own: " + JSON.stringify(left));
  assert.strictEqual(root, "19.76px", "the larger Text Size reached the app");
  assert.ok(landed.page === "about" && landed.bars > 0, "About at 21 px lands with its own scroll bar: " + JSON.stringify(landed));
  assert.ok(mid && ["goals", "limits", "emergency", "doctor"].every((r) => near(mid[r], landed[r])), "its rows under the finger where they land: " + JSON.stringify([mid, landed]));
});
