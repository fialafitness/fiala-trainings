// v386 (found by reading every layer for a way the page can stop taking touches, 18 Dec 2026): the home-screen app's swipe back ends only at the
// finger's lift, a cancel, or the next touch. A swipe under way whose lift the page never hears (the app put away with the finger still down)
// stayed slid: the page, the top bar and the tab bar took no touch and every sync's redraw waited, until the next touch, which did nothing
// but put the page back. The app going to the background now ends the swipe as a cancel does. The real page in headless Chrome as a
// home-screen app, real touches, the lift kept from the page (swipe-lost-v386-probe.mjs). Fails on v385.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));

test("v386: a swipe back whose lift never reaches the page ends when the app is put away: back on screen the page is in place and takes touches (v385: still slid, nothing reachable)", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "swipe-lost-v386-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
  assert.ok(!r.error, r.error);
  const still = { view: "training", swiping: false, busy: false, moved: false, pictures: 0, reached: ["card", "bar"] }, slid = { view: "training", swiping: true, busy: true, moved: true, pictures: 1, reached: ["body", "body"] };
  assert.deepStrictEqual(r.before, still); assert.deepStrictEqual(r.sliding, slid, "the page follows the finger");
  assert.deepStrictEqual(r.liftLost, slid, "the lift never came: still slid (only the next touch, or the app leaving, ends it)");
  assert.deepStrictEqual(r.backOnScreen, still, "put away and shown again: the workout's page as it was, its cards and the bar under the finger");
});

test("v386 guard: the app going out of sight cancels a swipe back", () => {
  const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
  assert.ok(src.includes('document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") swipeCancel(); });'));
});
