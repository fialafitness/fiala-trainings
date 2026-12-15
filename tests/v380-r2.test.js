// v380's check round 2 (checks-v316/v380/findings-r2/R2.txt in the parent folder): the swipe's picture of the page under a conversation emptied
// meanwhile (through a trip, through its workout: round 1's backKey lines, R2-4); the conversation's workout keeps the page under it by a token, so a
// second conversation's workout never takes it (R2-1); a picture's note or Goals box measured as v380's growBox measures the page's, with no scroll bar
// of its own (R2-2), after the widths of an earlier swipe went back (R2-3) and in a window made shorter (R2-5); a page left for another client's
// message with no settings page up comes back where it was (R2-O1). In headless Chrome (v380-r2-probe.mjs, each scene on a fresh page).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v380-r2-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;

test("R2-4: Jane's conversation over her card, a trip to Mia, Jane's conversation emptied by a sync: the swipe from Mia's page shows Jane's card and lands on it (it showed no picture: the key client/c1||over|)", () => {
  const r = ok(P(), "r4Trip");
  assert.strictEqual(r.before, "client/c2", "on Mia's page: " + JSON.stringify(r));
  assert.ok(r.picture && r.picture.secs === "vClientCard" && r.picture.h1 === "Jane Smith", "Jane's card under the finger: " + JSON.stringify(r));
  assert.strictEqual(r.landed, "card client/c1", "and there it lands: " + JSON.stringify(r));
});

test("R2-4: Jane's conversation over her card, its workout by the exercise's name, the conversation emptied by a sync: the swipe from the workout shows her card and lands on it (it showed no picture)", () => {
  const r = ok(P(), "r4Workout");
  assert.strictEqual(r.before, "training/t1", "on her workout: " + JSON.stringify(r));
  assert.ok(r.picture && r.picture.secs === "vClientCard" && r.picture.h1 === "Jane Smith", "her card under the finger: " + JSON.stringify(r));
  assert.strictEqual(r.landed, "card client/c1", "and there it lands: " + JSON.stringify(r));
});

test("R2-1: the conversation's workout, then a second conversation's workout: Back from the first workout comes back to its conversation over her card (Back names it, the swipe's key is the card's), then the card, then her page (the card was skipped)", () => {
  const r = ok(P(), "r1Nest");
  assert.strictEqual(r.before, "training/t1b", "the second workout: " + JSON.stringify(r));
  assert.deepStrictEqual(r.steps.slice(0, 3).map((s) => s.at), ["post training/t1", "training/t1", "post client/c1"], "the second conversation, the first workout, the first conversation: " + JSON.stringify(r));
  assert.strictEqual(r.steps[2].label, "Jane Smith", "its Back names her card: " + JSON.stringify(r));
  assert.ok(/\|card\|$/.test(r.steps[2].bk), "its swipe shows her card: " + JSON.stringify(r));
  assert.deepStrictEqual(r.steps.slice(3, 5).map((s) => s.at), ["card client/c1", "client/c1"], "then her card, then her page: " + JSON.stringify(r));
});

test("R2-2: a Mac window with a 15-point scroll bar, his note fitting it at 17 px, 18 px on its workout (it still fits): the picture's box and Delete Note where the page lands (27 points off: measured with the box's own scroll bar)", () => {
  const r = ok(P(), "r2Note");
  assert.ok(r.left && r.left.page === "note" && r.left.bars === 0 && r.wk === "training", "the note fits, its workout open: " + JSON.stringify(r));
  assert.ok(r.landed && r.landed.page === "note" && r.landed.bars === 0, "it lands with no page bar: " + JSON.stringify(r));
  assert.ok(r.mid && near(r.mid.h, r.landed.h) && near(r.mid.del, r.landed.del), "the box and Delete Note under the finger where they land: " + JSON.stringify([r.mid, r.landed]));
});

test("R2-3: a Mac window with a 15-point scroll bar just taller than Goals at 19 px; 24 px, a swipe begun and let go (its picture narrowed); 17 px, the swipe back: Goals' box where it lands (measured at the narrowed width, 24 points taller)", () => {
  const r = ok(P(), "r3Stale");
  assert.ok(r.left.bars === 0 && r.conv === "post" && r.first && r.first.w < r.left.w, "Goals fits, the conversation over it, the first swipe's picture narrowed: " + JSON.stringify(r));
  assert.ok(r.page === "goals" && r.landed.bars === 0, "Goals lands with no bar: " + JSON.stringify(r));
  assert.ok(r.mid && near(r.mid.top, r.landed.top) && near(r.mid.end, r.landed.end), "the box under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R2-5: a Mac window with a 15-point scroll bar just taller than Goals at 17 px, the conversation over it, the window made 120 shorter (Goals runs past), the swipe back: Goals' box where it lands (it kept the height it was taken at, its words cut in a box with a bar of its own, 24 points short)", () => {
  const r = ok(P(), "r5Shorter");
  assert.ok(r.left.bars === 0 && r.conv === "post" && r.page === "goals" && r.landed.bars === 15, "Goals fitted, lands with its own bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && r.mid.inner === r.landed.inner && near(r.mid.end, r.landed.end), "the box under the finger as it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R2-O1: her workout read half way down, or her page read down, left for another client's message (no settings page up): Back from that client's page lands where it was, the swipe's picture showing the same row (it came back at its top while the picture showed it scrolled)", () => {
  const r = ok(P(), "o1Place"), w = r.workout, pg = r.page;
  assert.ok(w.left.at === "training/t1" && w.left.y > 300 && w.mia.at === "client/c2", "her workout read down, then Mia's page: " + JSON.stringify(w));
  assert.ok(w.landed.at === "training/t1" && !w.landed.so, "the swipe from Mia's page lands on her workout: " + JSON.stringify(w));
  assert.strictEqual(w.landed.y, w.left.y, "where it was: " + JSON.stringify(w));
  assert.ok(w.pic && w.pic === w.left.row && w.landed.row === w.pic, "the picture's first row under the bar is where it lands: " + JSON.stringify(w));
  assert.ok(pg.left.at === "client/c1" && pg.left.y > 50 && pg.mia.at === "client/c2", "her page read down, then Mia's page: " + JSON.stringify(pg));
  assert.ok(pg.landed.at === "client/c1" && !pg.landed.so && pg.landed.y === pg.left.y, "Back lands on her page where it was: " + JSON.stringify(pg));
});
