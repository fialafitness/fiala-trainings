// v313 (his picks, 17 Nov 2026): Sets in an exercise's "…" (Default, or fewer for that exercise alone) as Reminders' Sort By, measured on the
// iOS 27.2 simulator (a 60-point row with the choice in grey under its name and a chevron; its list over the menu, the menu dimmed by half); its
// check rounds (the list taller than a sideways phone; the page sent to the top when a pick redrew the cards while the page glided to an
// exercise); and the client's look: the shorter exercise says "3 sets" from the first set, and its Done tick is in fern. Until now the CSS was
// pinned as text and the glide's fix as a line of code. Here headless Chrome lays the real pages out (look-v313-probe.mjs, made-up people).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v313-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

test("v313: the exercise's \"…\" has a Sets row 60 tall: \"Sets\" with the choice in effect under it in grey (\"Default (4 sets)\"), a chevron at its end", () => {
  assert.ok(!P.error, P.error); const m = P.menu; assert.ok(m && m.row && !m.error, JSON.stringify(m));
  assert.strictEqual(m.row.box.h, 60, "60 tall");
  const [name, sub] = m.row.parts; assert.ok(name && sub, "its name and its choice");
  assert.deepStrictEqual([name.text, sub.text], ["Sets", "Default (4 sets)"]);
  assert.ok(sub.box.y >= name.box.b - 0.5, "the choice under the name"); assert.strictEqual(sub.color, m.row.grey, "in grey");
  assert.ok(m.row.chev.length === 1 && m.row.chev[0].r <= m.row.box.r, "a chevron at its end");
});

test("v313: Sets opens its list over the menu, the menu behind dimmed by half; the choices indented for the tick, the one in effect ticked", () => {
  assert.ok(!P.error, P.error); const o = P.menu.open; assert.ok(o && o.sub, "the list");
  assert.ok(o.subopen && o.dim.length > 0 && o.dim.every((x) => x === "0.5"), "the menu behind at half");
  assert.strictEqual(o.expanded, "true");
  const ch = o.kids.filter((k) => !k.head); assert.deepStrictEqual(ch.map((k) => k.text), ["Default (4 sets)", "3 sets", "2 sets", "1 set"]);
  assert.ok(ch.every((k) => k.pad === "32px"), "room for the tick");
  assert.deepStrictEqual(ch.map((k) => !!k.tick), [true, false, false, false], "the tick on Default");
  assert.ok(o.subBox.x >= o.popBox.x - 0.5 && o.subBox.r <= o.popBox.r + 0.5, "over the menu");
});

test("v313 (the check rounds): on a phone turned sideways (402 tall) the Sets list of 12 fits what shows, scrolls inside, its head in sight", () => {
  assert.ok(!P.error, P.error); const s = P.sideways; assert.ok(s && !s.error, JSON.stringify(s));
  assert.ok(s.list.y >= 0 && s.list.b <= s.vh, "inside the screen (" + s.list.y + " to " + s.list.b + ")");
  assert.ok(s.scrolls && s.count >= 12, "it scrolls"); assert.ok(s.headIn, "its head in sight");
});

test("v313 (the second review): a number typed moves an exercise and the page glides to it; a pick that draws the cards again meanwhile never sends the page to the top: it ends with that exercise under the bar", () => {
  assert.ok(!P.error, P.error); const g = P.glide; assert.ok(g && !g.error, JSON.stringify(g));
  assert.notStrictEqual(g.label, "10", "the exercise got its new number");
  assert.ok(g.y1 > 1000, "the page stayed down the workout (" + g.y0 + " to " + g.y1 + ")");
  assert.ok(g.rowTop > 0 && g.rowTop < 200, "the exercise just under the bar (" + g.rowTop + ")");
});

test("v313: in the client's open card, the shorter exercise of a superset says \"3 sets\" (the others' count is the chips'), its Done tick in fern", () => {
  assert.ok(!P.error, P.error); const c = P.client; assert.ok(c && !c.error, JSON.stringify(c));
  assert.deepStrictEqual(c.sets, { shown: true, text: "3 sets" }, "\"3 sets\" on the shorter exercise");
  assert.strictEqual(c.other, false, "not on the others (their chips count)");
  assert.strictEqual(c.sep, "\"•\"", "\"3 sets • 8 reps • 90 sec rest\"");
  assert.ok(c.tick && c.tick.shown && c.tick.color === c.fern && c.doneText === "Done", "Done with its tick in fern");
});
