// v380's check round 4 (checks-v316/v380/findings-r4/R4.txt in the parent folder): on a Mac showing classic scroll bars, a picture taken with
// the page's own bar where nothing changes before the swipe back lands as it shows: About (no box of its own) kept its bar in a window it fits
// only at the full width, and the page on screen has its bar, so About lands with its bar too (R4-1: round 3's mirror branch widened the
// picture, 15 points, its rows 20 points off); with a page on screen that has no bar About lands without it, the picture widened (R3-2 kept).
// R4-O1 (older): the same About with no bar as it is left, the page on screen with its bar: About lands with that bar, the picture narrowed
// with it. R4-O2 (a): his workout left in the Client view (his default Coach) comes back in it from another client's page, where it was.
// In headless Chrome (v380-r4-probe.mjs, each scene on a fresh page; the Mac scenes style a 15-point scroll bar).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v380-r4-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;
const ROWS = ["title", "limits", "emergency", "doctor", "foot"];

test("R4-1: a Mac window with a 15-point scroll bar, About fitting it only at the full width and keeping its bar, its long conversation (with its bar), nothing changed: the swipe back's picture is About as it lands, with its bar (it was widened: 15 points wider, its rows 20 points off)", () => {
  const r = ok(P(), "r1Band");
  assert.ok(r.narrow > r.full && r.vh > r.full && r.vh < r.narrow && r.left.bars === 15 && r.conv.so === "post" && r.conv.bars === 15, "About in its band with its bar, the conversation with its own: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 15 && r.landed.w === r.left.w, "About lands as it was left, with its bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R4-1 (guard): the same with a short conversation (no bar of its own): About lands without its bar, and the picture is widened with it (round 3's R3-2)", () => {
  const r = ok(P(), "r1Short");
  assert.ok(r.left.bars === 15 && r.conv.so === "post" && r.conv.bars === 0, "About in its band with its bar, the conversation with none: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 0 && r.landed.w === r.left.w + 15, "About lands without its bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R4-1 (a trip): the same About in its band with its bar, another client's message, Back (that client's page, with no bar), the swipe back: Jane's page is drawn on the way with its bar, About lands with its bar, the picture as it lands", () => {
  const r = ok(P(), "r1Trip");
  assert.ok(r.left.bars === 15 && r.conv.v === "c2" && !r.conv.so && r.conv.bars === 0, "About in its band with its bar, then Mia's page with none: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 15 && r.landed.w === r.left.w, "About lands as it was left, with its bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R4-O1 (older): About in its band with no bar (it fits the window at the full width), its long conversation (with its bar), nothing changed: About lands with the conversation's bar, and the swipe back's picture is narrowed with it (it kept the full width: 15 points wider, its rows 20 points off)", () => {
  const r = ok(P(), "o1NoBar");
  assert.ok(r.left.bars === 0 && r.conv.so === "post" && r.conv.bars === 15, "About in its band with no bar, the conversation with its own: " + JSON.stringify(r));
  assert.ok(r.page === "about" && r.landed.bars === 15 && r.landed.w === r.left.w - 15, "About lands with the bar: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ROWS.every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R4-O2 (a): his workout switched to the Client view (his default Coach), read down, another client's message, Back (her page), Back: the workout comes back in the Client view where it was (it came back in the Coach view at the Client view's scroll)", () => {
  const r = ok(P(), "o2Look");
  assert.ok(r.left.v === "training/t1" && r.left.client === true && r.left.y > 300 && r.mia === "client/c2|", "the workout read down in the Client view, then Mia's page: " + JSON.stringify(r));
  assert.ok(r.landed.v === "training/t1" && r.landed.client === true && r.landed.max === r.left.max, "back in the Client view (its own page, not the Coach view's): " + JSON.stringify(r));
  assert.ok(Math.abs(r.landed.y - r.left.y) <= 5, "where it was (within the 4 points of R4-O2 (b), not fixed): " + JSON.stringify(r));
});
