// v393 (the owner's picks of 22 Dec 2026, the set bar redesign; the pictures in .claude/mockups/set-bar/, his "Yes I love what you did" and
// "Yes start"): the set bar a 40-point capsule of small pills, the sets done filled fern, the set you are on a glowing fern outline round "3 of 5"
// (no "Set"; VoiceOver still hears "Set 3 of 5, current"), a set done looked at again filled with the glow, the sets ahead plain numbers; the
// weight and reps boxes 66 points tall with 22-point corners (label, number and size as before); a superset's exercises on the card itself, no grey
// panel each, a darker full-width line between them, her letter in a small grey circle; the coach's card with every box at 22 points and the sets
// circle the bar's 40; a finished card's sets as pills with fern number circles, its "1a" in a grey circle, as on a card still to come, the line
// under the name beside it. All read off the real page in headless Chrome (set-bar-v393-probe.mjs), light and dark; all but the lone exercise's
// (it guards the first build, which drew an empty circle there) fail on v392; each check round's fails on the build before it.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (mode) => { const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "set-bar-v393-probe.mjs"), mode], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop()); assert.ok(!r.error, r.error); return r; };
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1, what + ": " + a + " vs " + b);

for (const mode of ["light", "dark"]) {
  let R = null; const get = () => (R ||= run(mode));
  test(`v393 (${mode}): the set bar is a 40-point capsule of 28-point pills: done filled fern, the one she is on a glowing fern outline round "3 of 5", the ones ahead plain`, () => {
    const { tokens: T, client: c } = get();
    assert.strictEqual(T.line, mode === "dark" ? "rgba(84, 84, 88, 0.6)" : "rgba(60, 60, 67, 0.29)", "the line's grey, Apple's separator");
    assert.deepStrictEqual([c.track.h, c.track.r, c.track.pad], [40, "999px", "6px"], "the track (v392: 48 tall, 14-point corners, 4 in)");
    for (const ch of c.chips) assert.deepStrictEqual([ch.h, ch.r], [28, "999px"], "every pill 28 tall and round (" + ch.text + ")");
    const [d1, d2, cur, a4, a5] = c.chips;
    for (const d of [d1, d2]) { assert.strictEqual(d.cls, "done"); assert.strictEqual(d.bg, T.done, "a set done is the fern"); assert.strictEqual(d.color, T.doneInk); assert.strictEqual(d.shadow, "none"); }
    assert.strictEqual(cur.cls, "cur"); assert.strictEqual(cur.text, "3 of 5", "the one she is on says only \"3 of 5\" (v392: \"Set 3 of 5\")"); assert.strictEqual(cur.aria, "Set 3 of 5, current", "VoiceOver keeps the word");
    assert.strictEqual(cur.bg, "rgba(0, 0, 0, 0)", "nothing filled under it (v392: white, or grey in dark)");
    assert.ok(cur.shadow.includes(T.done + " 0px 0px 0px 2px inset"), "a 2-point fern outline: " + cur.shadow);
    assert.ok(/ 0px 0px 10px [12]px$/.test(cur.shadow) && cur.shadow.split(", rgba").length === 2, "and a glow round it: " + cur.shadow);
    for (const a of [a4, a5]) { assert.strictEqual(a.cls, ""); assert.strictEqual(a.bg, "rgba(0, 0, 0, 0)", "a set ahead is a plain number, no pill"); }
  });
  test(`v393 (${mode}): a set done, looked at again, is filled fern with the glow`, () => {
    const { tokens: T, clientBack: c } = get(), d = c.chips[0];
    assert.strictEqual(d.cls, "done cur"); assert.strictEqual(d.text, "1 of 5"); assert.strictEqual(d.bg, T.done);
    assert.ok(/0px 0px 10px [12]px$/.test(d.shadow) && !d.shadow.includes("inset"), "the glow, no outline: " + d.shadow);
  });
  test(`v393 (${mode}): the weight and reps boxes are 66 points tall with 22-point corners, label and number as before, lined up with the bar`, () => {
    const { client: c } = get();
    assert.deepStrictEqual([c.log.h, c.log.r, c.log.num, c.log.lab], [66, "22px", "22px", "13px"], "(v392: 74 tall, 14-point corners)");
    near(c.log.l, c.track.l, "the box starts where the bar does");
  });
  test(`v393 (${mode}): the bar behaves as v392's: two sets share it equally, and a tap anywhere on its 40 points (above or below a pill, in a gap) picks the nearest set`, () => {
    const { two, edgeTaps } = get();
    assert.ok(two.length === 2 && Math.abs(two[0] - two[1]) <= 1, "equal shares, the one she is on no wider (the first build gave it 1.6 shares): " + two);
    const want = { above: 3, below: 1, end: 4, gap: 1 };
    for (const e of edgeTaps) { assert.ok(e.outside, "the tap is off the pill itself: " + JSON.stringify(e)); assert.strictEqual(e.got, want[e.where], "a tap " + e.where + " the pill picks it (the first build: nothing, the pill only 28 tall): " + JSON.stringify(e)); }
  });
  test(`v393 (${mode}), check round 1: the folded card's circle sits on the name's first line (F1); the boxes keep 8 above and below (F4); a right-clicked exercise's ring keeps the line straight (F2); no glow from the one she is on scrolled out of sight (F3)`, () => {
    const { r1, ring, glowOff: g } = get();
    assert.ok(Math.abs(r1.circleOff) <= 0.6, "the circle centred on the name's first line (round 1: 2 px low): " + r1.circleOff);
    assert.deepStrictEqual(r1.boxPad, ["8px", "8px"], "room for a wrapped label (round 1: none)");
    assert.deepStrictEqual([ring.rowR, ring.ring, ring.inset, ring.line], ["0px", "2px solid", "4px", "1px"], "the ring inside the row, its corners square (round 1: an outline on 16-px corners bent the line)");
    assert.ok(g.scrolls && g.off && !/10px/.test(g.sh), "scrolled away, no glow: " + JSON.stringify(g));
    assert.ok(g.backOn && /10px/.test(g.shBack), "scrolled back, the glow again: " + JSON.stringify(g));
  });
  test(`v393 (${mode}), check round 2: a press on a pill taken back by sliding onto the bar picks nothing (R2-1); a tap at a scrolled bar's left end picks the first set in sight (R2-2); a resize reads the glow again (R2-4); the bar shows the hand (R2-5)`, () => {
    const { r2 } = get();
    assert.strictEqual(r2.cursor, "pointer", "the hand over the bar round the pills");
    assert.strictEqual(r2.takenBack, 0, "taken back: still on set 1, as in v392 (round 2: it picked set 5)");
    assert.ok(r2.leftEnd.scrolled > 0 && r2.leftEnd.first > 0, "(the setup) scrolled, sets out of sight on the left: " + JSON.stringify(r2.leftEnd));
    assert.strictEqual(r2.leftEnd.got, r2.leftEnd.first, "the first set in sight, not the one before it: " + JSON.stringify(r2.leftEnd));
    const z = r2.resize;
    assert.ok(!z.wide.scrolls && !z.wide.off && z.narrow.scrolls && z.narrow.curOut, "(the setup) twelve sets on set 11 fit a Mac's window; narrowed to a phone, set 11 is past the bar's end: " + JSON.stringify(z));
    assert.ok(z.narrow.off && z.narrow.fr === "20px", "the resize reads the bar again: no glow at its end, the end fading (round 2: both stale): " + JSON.stringify(z));
  });
  test(`v393 (${mode}), check round 3: a resize behind another page leaves the bar's glow and end fade (R3-1); the set before the first in sight ends past the bar's clip (R3-2)`, () => {
    const { r3 } = get();
    assert.deepStrictEqual(r3.hidden.before, { off: false, fr: "20px" }, "(the setup) on set 7 of 12, in sight, more past the end: " + JSON.stringify(r3.hidden));
    assert.deepStrictEqual(r3.hidden.after, r3.hidden.before, "after a resize while hidden, as it was (round 3: no glow, no fade, until scrolled): " + JSON.stringify(r3.hidden));
    assert.ok(r3.clip.first > 0 && r3.clip.prevEnd <= -0.5, "the one before ends past the clip (round 3: exactly on it, a hairline in WebKit): " + JSON.stringify(r3.clip));
    assert.ok(r3.clip.firstStart >= 4.5 && r3.clip.firstStart <= 6.5, "the first in sight still rests about 6 in: " + JSON.stringify(r3.clip));
  });
  test(`v393 (${mode}), check round 4: a bar that scrolls opens at its start on sets 1 to 3, its first set 6 in as above and below (R4-1)`, () => {
    for (const r of get().r4) { assert.ok(r.scrolls, "(the setup) twelve sets scroll"); assert.deepStrictEqual([r.scroll, r.firstIn], [0, 6], "on set " + r.on + " (round 4: opened at 1, the first set 5 in): " + JSON.stringify(r)); }
  });
  test(`v393 (${mode}): an exercise of its own has no letter, so no grey circle by its name`, () => {
    const { client: c } = get();
    assert.strictEqual(c.solo.letter, "", "one exercise, no letter");
    assert.ok(c.solo.content === "none" || c.solo.bg === "rgba(0, 0, 0, 0)", "no circle drawn (the first build drew an empty grey one at the name's first letter): " + JSON.stringify(c.solo));
  });
  test(`v393 (${mode}): a superset's exercises sit on the card, no grey panel each, a darker full-width line between them, her letter in a grey circle`, () => {
    const { tokens: T, superClient: s } = get();
    assert.ok(s.multi && s.rows.length === 2);
    for (const r of s.rows) {
      assert.deepStrictEqual([r.bg, r.r], ["rgba(0, 0, 0, 0)", "0px"], "no panel (v392: a grey panel with 16-point corners)");
      near(r.log.l, s.track.l, "the boxes line up with the bar (v392: 10 points further in)");
      assert.deepStrictEqual([r.disc.w, r.disc.h, r.disc.r, r.disc.bg], ["26px", "26px", "50%", T.glyph], "the letter in a 26-point grey circle (v392: a grey letter alone)");
    }
    assert.deepStrictEqual(s.rows.map((r) => r.disc.content), ['"A"', '"B"']);
    assert.strictEqual(s.rows[1].bt, "1px " + T.line, "the line between them");
    near(s.rows[1].box.l, s.rows[0].box.l - 0, "both rows the card's width"); near(s.rows[0].box.w, s.track.w + 32, "the line runs edge to edge");
  });
  test(`v393 (${mode}): a card still to come has its number in a grey circle, the line under the name starting where the name does`, () => {
    const { tokens: T, ahead: a } = get();
    assert.ok(a.ahead);
    assert.deepStrictEqual([a.label.box.w, a.label.box.h, a.label.r, a.label.bg], [28, 28, "50%", T.glyph]);
    near(a.sumL, a.nameL, "\"4 sets · 6 reps\" under the name");
  });
  test(`v393 (${mode}): the coach's card: every box with 22-point corners, the sets circle the bar's height, the superset as hers`, () => {
    const { tokens: T, superCoach: s } = get();
    assert.deepStrictEqual([s.count.w, s.count.h], [40, 40], "the sets circle (v392: 48)");
    for (const r of s.rows) {
      assert.deepStrictEqual([r.bg, r.r], ["rgba(0, 0, 0, 0)", "0px"], "no panel");
      assert.ok(r.specs.length >= 2 && r.specs.every((v) => v === "22px"), "reps and rest boxes: " + r.specs);
      assert.strictEqual(r.nameR, "22px", "the name box"); assert.strictEqual(r.label.r, "22px", "the 1a box");
      near(r.log.l, s.track.l, "the boxes line up with the bar");
    }
    assert.strictEqual(s.rows[1].bt, "1px " + T.line);
  });
  test(`v393 (${mode}): a finished card's sets are pills with fern number circles; her "1a" in a grey circle, the coach's box round`, () => {
    const { tokens: T, finClient: c, finCoach: k } = get();
    for (const f of [c, k]) {
      assert.ok(f.done && f.sets.length === 4);
      for (const s of f.sets) assert.deepStrictEqual([s.r, s.n, s.nbg], ["22px", "50%", T.done], "a set a pill, its number a fern circle (v392: 14-point rows, 9-point squares)");
      assert.strictEqual(f.line, "1px " + T.line);
    }
    for (const s of c.sets) assert.strictEqual(s.h, 44);
    for (const l of c.labels) assert.deepStrictEqual([l.w, l.h, l.r, l.bg], [28, 28, "50%", T.glyph], "her \"1a\" in a grey circle");
    for (const l of k.labels) assert.strictEqual(l.r, "22px", "the coach's 1a box");
  });
}
