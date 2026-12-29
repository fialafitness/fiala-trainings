// v372, check round 6 (the Clients page redesign): the swipe back's picture against where the page lands. No picture of a sign-in page, nor one kept
// across a sign-in (G-1); the home pictured on another day drawn fresh (G-2); no picture of the Clients page in Reorder (G-3).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "clients-v372-r6-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v372 (check round 6, G-1): after a sign-in, the swipe back from a client's conversation opened from the message banner never shows the sign-in page", () => {
  assert.ok(!P.error, P.error);
  assert.ok(!(P.g1.held && P.g1.held.secs.includes("vLogin")), "the sign-in page under the finger: " + JSON.stringify(P.g1.held));
  assert.strictEqual(P.g1.landed.view, "client/a5");
});

test("v372 (check round 6, G-2): the home pictured the evening before is drawn fresh the next day: the picture's day and row are where the home lands", () => {
  const s = P.g2.swipe;
  assert.ok(s.held && s.held.row, JSON.stringify(s.held));
  assert.deepStrictEqual([s.held.date, s.held.row.x, s.held.row.first], [s.landed.date, s.landed.row.x, s.landed.row.first], "the picture as it lands");
});

test("v372 (check round 6, G-3): the Clients page left in Reorder is never pictured in Reorder's look: the swipe back shows the home as it lands", () => {
  assert.strictEqual(P.g3.homePic, null, "no picture kept in Reorder's look");
  const s = P.g3.swipe;
  assert.ok(s.held, "a fresh picture of the home");
  assert.deepStrictEqual([s.held.title, s.held.grips, s.held.row && s.held.row.x], [s.landed.title, 0, s.landed.row && s.landed.row.x], "the picture as it lands: " + JSON.stringify(s));
});

test("v372 (check round 7, H-1): the date moved on and back (a swipe begun and let go back in between): the next swipe's picture is where the home lands", () => {
  const s = P.h1; assert.ok(s.held && s.held.row, JSON.stringify(s));
  assert.deepStrictEqual([s.held.date, s.held.row.x, s.held.row.first], [s.landed.date, s.landed.row.x, s.landed.row.first], "the picture as it lands: " + JSON.stringify(s));
});

test("v372 (check round 7, H-2): a client's page pictured the day before is never shown under the next day's swipe back (the plain colour)", () => {
  assert.strictEqual(P.h2.held, null, "yesterday's picture under the finger: " + JSON.stringify(P.h2.held));
  assert.strictEqual(P.h2.landed.view, "client/a3");
});

test("v372 (check round 7, H-3): a workout's Reorder and the Templates page's Reorder, left by another client's banner, are never kept in Reorder's look", () => {
  assert.ok(!P.h3.ro.includes(true), "the workout pictured in Reorder: " + JSON.stringify(P.h3));
  assert.strictEqual(P.h3.tplOn, true, "the Templates page was in Reorder");
  assert.ok(!P.h3.tplRo.includes(true), "the Templates page pictured in Reorder: " + JSON.stringify(P.h3));
});

test("v372 (check round 8, I-1): a workout in its Reorder left from the conversation over it: the conversation's picture stays, the workout's Reorder picture goes", () => {
  assert.deepStrictEqual([P.i1.c1, P.i1.c2, P.i1.view], [true, true, "client/a2"], JSON.stringify(P.i1));
  assert.deepStrictEqual([P.i1.conv, P.i1.workRo], [1, false], "the conversation kept, no Reorder look: " + JSON.stringify(P.i1));
});

test("v372 (check round 8, I-2): the home drawn before midnight and left after it is pictured with the day it was drawn: the swipe back's picture is where the home lands", () => {
  const s = P.i2; assert.ok(s.held && s.held.row, JSON.stringify(s));
  assert.deepStrictEqual([s.held.date, s.held.row.x, s.held.row.first], [s.landed.date, s.landed.row.x, s.landed.row.first], "the picture as it lands: " + JSON.stringify(s));
});

test("v372 (check round 9, J-1): a client's page redrawn in place after midnight (Up next's fold) keeps its picture for the swipe back", () => {
  assert.deepStrictEqual([P.j1.had, P.j1.by, P.j1.view], [true, true, "training"], JSON.stringify(P.j1));   // (v405: by its preview's Start workout)
  assert.ok(P.j1.swipe.held && P.j1.swipe.held.secs.includes("vClient"), "the plain colour, or another page: " + JSON.stringify(P.j1.swipe));
});

test("v372 (check round 9, J-1, J-2): the day goes with every drawing of a whole page in place, and a conversation's drawing changes with the day", () => {
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  assert.ok(src.includes("  function renderClient() {\n    if (!settingsOpen) drawnDay = today();"), "renderClient");
  assert.strictEqual((src.match(/renderTemplates\(c\); nav\.curKey = screenKey\(\); drawnDay = today\(\);/g) || []).length, 2, "the Templates' slide and Week tabs");
  assert.ok(src.includes('if (settingsOpen === "cvideos") { paintCoachVideos(); drawnDay = today(); }') && src.includes('if (settingsOpen === "cnotes") { paintCoachNotes(); drawnDay = today(); }') && src.includes("pgRange = b.dataset.range; paintWorkouts(); drawnDay = today();"), "the Notes, Videos and Workouts switches");
  assert.ok(src.includes("body.dataset.thDay === today()") && src.includes("box.dataset.thDay === today()") && (src.match(/dataset\.thDay = today\(\);/g) || []).length === 2, "J-2: a conversation is drawn again on a new day (its own mark, check round 10, K-1)");
});

test("v372 (check round 10, K-1): the note sheet's chat scrolled up keeps its place when the first sync after midnight draws it anew", () => {
  assert.ok(P.k1 && P.k1.max > 200 && P.k1.before > 100 && P.k1.before < P.k1.max - 100, "a chat scrolled to its middle: " + JSON.stringify(P.k1));
  assert.ok(Math.abs(P.k1.after - P.k1.before) <= 2, "kept its place: " + JSON.stringify(P.k1));
});

test("v372 (check round 11, L-1, a known limit older than v372): the note sheet's chat read further up goes to its newest when a sync changes something without a new message (rounds 11 to 14 tried keeping its place; each try moved another case); a new message goes to the newest", () => {
  assert.ok(P.k1.before2 > 100, "read in its middle: " + JSON.stringify(P.k1));
  assert.ok(Math.abs(P.k1.after2 - P.k1.max2) <= 2, "goes to its newest, as v371: " + JSON.stringify(P.k1));
  assert.ok(Math.abs(P.k1.newest - P.k1.max3) <= 2, "a new message: the newest: " + JSON.stringify(P.k1));
});

test("v372 (check round 12, M-1): the note sheet's chat at its newest stays at its newest when its newest message grows with nothing new", () => {
  assert.ok(P.k1.max4 > P.k1.max3, "the chat grew: " + JSON.stringify(P.k1));
  assert.ok(Math.abs(P.k1.grown - P.k1.max4) <= 2, "at its newest: " + JSON.stringify(P.k1));
});

test("v372 (check round 13, N-1): a chat resting a few points above its end, its newest wholly in sight, counts as at its newest", () => {
  assert.ok(P.k1.near >= 8 && P.k1.near <= 12, "10 points above its end: " + JSON.stringify(P.k1));
  assert.ok(P.k1.nearAfter <= 2, "at its newest after the growth: " + JSON.stringify(P.k1));
});
