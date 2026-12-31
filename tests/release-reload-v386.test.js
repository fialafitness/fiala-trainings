// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"): the page reloaded itself into a newer release as it
// came back on screen (within 0.8 s of the return when the worker answered in time, or at once when the release was known from before), and
// until the new page was drawn the old screen stood still and took no touch. Measured in the home-screen app on the iOS 27.2 simulator (a
// made-up coach, about 1,400 workouts): the reload began 0.27 s after the return and the new page was up 0.53 s after it; asked for as the app
// leaves the screen instead, the new page was there 0.02 s after the return. The page now reloads only while it is out of sight.
// Each scene runs in a process of its own (release-reload-v386-probe.mjs). All but "busy" fail on v385 ("picking" too: v385 reloaded under the picker);
// "tapped" fails on v414.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (scene) => JSON.parse(execFileSync(process.execPath, [path.join(here, "release-reload-v386-probe.mjs"), scene], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("v386: a newer release known while he looks: no reload under him; the page reloads as he leaves, and never as he comes back", () => {
  const r = run("back-known");
  assert.strictEqual(r.told, 0, "told while on screen: nothing happens");
  assert.strictEqual(r.left, 1, "he leaves: one reload, out of sight");
  assert.strictEqual(r.back, 0, "he comes back with a newer release known: no reload (v385 reloaded here, 'before the first tap')");
  assert.strictEqual(r.leftAgain, 1, "and it goes as he next leaves");
});

test("v386: he comes back, the page asks and the worker answers at once with a newer release: no reload on screen (v385: within 0.8 s of the return); it goes as he leaves", () => {
  const r = run("back-answer");
  assert.strictEqual(r.left, 0);
  assert.strictEqual(r.asked, 1, "the page still asks the worker as it comes back");
  assert.strictEqual(r.back, 0, "the answer came 60 ms after the return: the page stays as it is");
  assert.strictEqual(r.leftAgain, 1);
});

test("v386: the worker's word in a page's first second (a launch) reloads nothing either", () => {
  const r = run("launch");
  assert.strictEqual(r.told, 0, "v385 reloaded a page told within 0.8 s of its start");
  assert.strictEqual(r.left, 1);
});

test("v386: an answer that comes just after he left (a weak signal's download) reloads the page then, out of sight, a moment on", () => {
  const r = run("late-answer");
  assert.strictEqual(r.back, 0); assert.strictEqual(r.asked, 1); assert.strictEqual(r.leftBefore, 0);
  assert.strictEqual(r.atOnce, 0, "not in the answer's own moment");
  assert.strictEqual(r.soonAfter, 1, "50 ms on, still away: the reload (v385 waited for his return and reloaded under him)");
});

test("v386: an answer handed over as the app wakes, long after he left, never reloads it under him; nor one whose moment finds the page back on screen", () => {
  const a = run("woken-answer");
  assert.strictEqual(a.woken, 0, "ten minutes away, the answer as it wakes, then on screen: no reload");
  assert.strictEqual(a.left, 1, "as he next leaves");
  const b = run("woken-race");
  assert.strictEqual(b.back, 0, "back on screen 20 ms after the answer: no reload");
  assert.strictEqual(b.left, 1);
});

test("v386: still never over a sheet or typing: a sheet up as he leaves holds the reload until a leave with none", () => {
  const r = run("busy");
  assert.deepStrictEqual([r.leftWithSheet, r.back, r.left], [0, 0, 1]);
});

test("v386: a box typed in holds it too; v418: one only tapped that nobody can type in (the client's look: an exercise's name) does not", () => {
  const r = run("tapped");
  assert.deepStrictEqual([r.leftTyping, r.back, r.left], [0, 0, 1]);
});

test("v386: nor while a photo or video is being picked (the phone's picker up may count as leaving): the reload waits for a leave after the pick has answered", () => {
  const r = run("picking");
  assert.deepStrictEqual([r.leftPicking, r.picked, r.left], [0, 0, 1]);
});

test("v386 guard: the page's reload is asked for only by settle(), which refuses a page on screen", () => {
  const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
  const m = /function watchReleases\(mine\) \{[\s\S]*?\n  \}\n/.exec(src); assert.ok(m, "watchReleases found");
  const body = m[0];
  assert.strictEqual((body.match(/location\.reload\(\)/g) || []).length, 1, "one reload in it");
  assert.ok(/const settle = \(\) => \{ if \(newest > mine && document\.visibilityState !== "visible" && !busy\(\)\)/.test(body), "settle() asks that the page is out of sight");
  assert.ok(!/resumedAt/.test(body), "no reload timed from the return");
});
