// A workout under a page opened from it (Health & safety, an exercise's conversation): its title's and its exercises' names' boxes are as tall as their words in its picture under the swipe back and on the
// page as it lands, and the two agree, so nothing hops (v418, the title's cut letters: the owner's "Yes fix it", 30 Dec 2026; its check rounds). A page under another cannot be measured, so its boxes are
// measured as it lands, before it is painted; what waits for a press to end (the title giving its room back, a name's capitals) is done at the click, before that picture is taken. The page plays in
// names-land-probe.mjs (the real one, headless Chrome). All fail on the release before it.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const o = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "names-land-probe.mjs")], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 24 }).trim().split("\n").pop());

test("a larger Text Size since the workout went under a page opened from it: its picture under the swipe back shows its title and its exercises' names whole, and the page lands with them so, at its place at once (the last line of each was cut, the names' until their cards were next drawn)", () => {
  assert.ok(!o.error, o.error); assert.deepStrictEqual(o.errs, []);
  const { page, under, on, seen: [seen, at], landed: [landed, rests], frames } = o.shot; assert.strictEqual(page[0], true, "Health & safety over it"); assert.ok(parseFloat(page[1]) > 17, "a larger Text Size: " + page[1]); assert.deepStrictEqual([under, on], [true, "training"]);
  assert.strictEqual(seen.length, 5); assert.deepStrictEqual(seen, landed); assert.ok(seen[0][1] <= 0 && seen.slice(1).every((n) => n[1] <= 2), "nothing hidden: " + JSON.stringify(seen));
  assert.deepStrictEqual(frames, [rests], "at its place from the first frame it is painted in: " + frames.join(", ")); assert.ok(Math.abs(at - rests) <= 1, "the picture and the page agree (In person's row above them grew by 6 points with the letters): " + at + ", " + rests);
});
test("that page opened with the title still typed in: its row gives its room back before the workout's picture is taken, so the picture under the swipe back stands as the page lands (it stood 16 points lower and the page hopped)", () => {
  for (const by of ["finger", "mouse"]) assert.deepStrictEqual(o.left[by], [76, true, "training", 0], by);
});
test("that page opened with an exercise's name just typed in small letters, which takes a line more with the capitals it gets as it is left: it has them before that picture is taken too (the cards under it hopped by that line)", () => {
  for (const by of ["finger, a name", "mouse, a name"]) { const [typed, over, on, off, more] = o.left[by]; assert.deepStrictEqual([over, on, off], [true, "training", 0], by); assert.ok(typed >= 44 && more >= 20 && more <= 26, by + ": a line more: " + typed + ", " + more); }
});
const whole = (n) => { assert.ok(n[1][0] > 60, "names of two lines or more: " + JSON.stringify(n)); assert.ok(n[0][1] <= 0 && n.slice(1).every((x) => x[1] <= 2), "nothing hidden: " + JSON.stringify(n)); };
test("the same two just typed in and then scrolled out of sight above: a click on an exercise's \"…\" opens its menu, eight points under its button, and nothing in sight moves (what waited for the press to end is done at that click: where a browser does not hold the page, all in sight hopped by it; where it does, the news of that scroll, a frame late, closed the menu this very click had opened)", () => {
  assert.deepStrictEqual(Object.keys(o.away), ["finger", "mouse", "finger, a name", "mouse, a name"]);
  for (const [by, [typed, more, ...menu]] of Object.entries(o.away)) { assert.ok(typed && (by.endsWith("name") ? more >= 20 && more <= 26 : more === -16), by + ": its height: " + more); assert.deepStrictEqual(menu, [true, 8, 0], by); }
});
test("the title typed in and scrolled out of sight above, then the window left for another and come back to: nothing in sight moves, however often (its row gives its room back as the window is left and takes it again at the return: in Safari on a Mac all in sight hopped by it at both)", () => {
  const { zoomed, ...plain } = o.back; assert.deepStrictEqual(plain, { none: [true, 0, 0, 0, 0, 0, 0], held: [true, 0, 0, 0, 0, 0, 0] });
  assert.strictEqual(zoomed.shift(), true); assert.strictEqual(zoomed.length, 16); assert.ok(zoomed.every((d) => Math.abs(d) <= 3), "Safari's page zoom: " + zoomed.join(" "));   // (it knows whole points only: a fraction lost at each step, always the same way, had the page creep by 1 to 3 points at every return; check round 6)
  assert.deepStrictEqual(o.putAway, [0, 0, 0, 0, 0, 0]);   // what such a step leaves over is never paid by another page, the title's own put away meanwhile
});
test("the workout drawn anew while such a page lay over it (another client's message opened from its banner over an exercise's conversation, and Back): back on it its title and its exercises' names are whole (hidden they measure as nothing: each name stood one line tall)", () => {
  assert.deepStrictEqual(o.redrawn.way, ["post t1", "post c2", "cnotes c2", "- c2", "post t1", "- t1"]); assert.strictEqual(o.redrawn.back.length, 5); assert.deepStrictEqual(o.redrawn.back, o.redrawn.drawn); whole(o.redrawn.back);
});
test("the Text Size made larger there, the swipe back begun and let go, and the size made as it was: the workout's picture has the names' boxes of the size it is shown at again, and stands where the page lands", () => {
  const { larger, under, on, seen: [seen, at], landed: [landed, rests] } = o.twice; assert.ok(Math.abs(at - rests) <= 1, at + ", " + rests); assert.deepStrictEqual([under, on], [true, "training"]); whole(larger); assert.ok(larger[1][0] > landed[1][0], "larger: " + JSON.stringify([larger, landed])); assert.deepStrictEqual(seen, landed); whole(landed);
});
test("a failed save's banner over the workout too, its words larger with the Text Size: what is under it stands in that picture where the page lands (9 points higher, and 6 more for In person's row)", () => { assert.deepStrictEqual(o.banner, [true, true, "training", "one place"]); });
test("the same, that save gone through while the page lay over it: what stood under the banner goes up by the room the banner had when the picture was taken, whatever the Text Size is now", () => { assert.deepStrictEqual(o.gone, [true, true, true, "training", "one place"]); });
test("the window made narrower while the workout lay under such a page (an iPad turned): back on it its title and its exercises' names are whole (a name kept the wide page's one line until its cards were next drawn)", () => {
  const { over, on, back, drawn } = o.turned; assert.deepStrictEqual([over, on], [true, "training"]); assert.strictEqual(back.length, 5); assert.deepStrictEqual(back, drawn); whole(back);
});
