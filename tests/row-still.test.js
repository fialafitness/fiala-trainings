// The owner's screenshot of 29 Dec 2026, a workout's row swiped open: "the swipe also lifts a little bit". The row stood 4 pixels of the iPhone's
// screen (1.33 points) over its own place for as long as it was out, a black line under it, and dropped back as it closed. Why, measured in WebKit's
// own layers: what cuts sideways alone (overflow-x: clip) has a box with no top or bottom, 2 million points tall; one inside another (main's inside the
// body's, since v286) made a box of 33 million, and there WebKit's numbers place a layer only to the nearest point or two. With one alone the row
// stands in its place, to the screen's pixel. Chrome draws it right either way, so no picture of Chrome's shows the lift: what makes it is looked for in
// the page itself (row-still-probe.mjs: the real page, a phone and a computer's window, made-up people).
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), html = fs.readFileSync(path.join(here, "../index.html"), "utf8");
const run = (way) => new Promise((done) => execFile(process.execPath, [path.join(here, "row-still-probe.mjs"), way], { encoding: "utf8", timeout: 180000 }, (e, so) => { try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ error: String((e && e.message) || so || "no answer").slice(0, 600) }); } }));
const [phone, mac] = await Promise.all(["phone", "mac"].map(run)), WAYS = [["a phone", phone], ["a computer's window", mac]];
const scene = (o) => { assert.ok(o && !o.error, (o && o.error) || "the scene ran"); return o; };

test("(v407) a row slid open stays in its own line: round it one thing alone cuts sideways with no top or bottom, the page itself, on the client's page, a client's page, the templates and a workout's exercises", () => {
  for (const [who, o] of WAYS) { scene(o); const all = Object.entries(o.rows); assert.strictEqual(all.length, 4, "each place whose rows slide");
    for (const [k, x] of all) { const say = who + ", " + k + ": " + JSON.stringify(x); assert.ok(x && x.n >= 3 && x.swiped, "its row slid open; " + say);
      for (const s of [x.half, x.open].filter(Boolean)) { assert.ok(s.up.length === 1 && /^body\b/.test(s.up[0]), "the body's cut alone; " + say); assert.ok(s.moved.length && s.moved.every(([dx, dy]) => dx < -20 && dy === 0), "it goes sideways, never up or down; " + say); assert.deepStrictEqual(s.off, s.acts, "its top and foot are its buttons' own; " + say); } } }
  assert.ok(Object.values(phone.rows).every((x) => x.half), "looked at under the finger too");
});

test("(v407) no page has one such cut inside another, in the coach's app or a client's", () => {
  for (const [who, o] of WAYS) { scene(o); const all = Object.entries(o.pages); assert.strictEqual(all.length, 17, "ten pages of the coach's, seven of a client's");
    for (const [k, x] of all) { assert.strictEqual(x.main.length, 1, "one page up; " + who + ", " + k + ": " + JSON.stringify(x)); assert.deepStrictEqual([x.twice, x.half.length], [[], 1], who + ", " + k + ": " + JSON.stringify(x)); } }
  const css = html.slice(html.indexOf("<style>"), html.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepStrictEqual((css.match(/[^{}]*\{[^{}]*(?<![-\w])overflow(-[xy]|-inline|-block)?:[^;}]*\bclip\b[^{}]*\}/g) || []).map((s) => s.trim().replace(/\s+/g, " ")), ["body { overflow-x: clip; }"], "and none is written but the body's");
});

test("(v407) the body's own cut does what both did: the page sliding off under the swipe back never makes the window wider", () => {
  for (const [who, o] of WAYS) { scene(o); assert.strictEqual(o.slid[0], o.slid[1], who + ": " + o.slid); }
});
