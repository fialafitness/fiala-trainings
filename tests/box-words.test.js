// What a set's Weight and Reps (Time, Distance) boxes say is never cut (the owner's "Fix it", 29 Dec 2026: the grey "Bodyweight" read "Bodywei…" from one Text Size step above the usual on the owner's width of phone, "Body…" at the
// largest, and on the narrowest phones at the usual size already): the words as much smaller as it takes, everything around them where it was. The page plays in box-words-probe.mjs (the real one, headless Chrome), once in
// the Coach view and once in the client's app; a first open whose Inter comes late and the swipe back are in tempo-line.test.js. All fail on the build before it but three: the third (nothing moves), a finished card's numbers (they were right before, and share a ruler now) and the last.
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), play = async (who) => JSON.parse((await promisify(execFile)(process.execPath, [path.join(here, "box-words-probe.mjs"), who], { encoding: "utf8", timeout: 240000 })).stdout.trim().split("\n").pop());
const [coach, her] = await Promise.all([play("coach"), play("client")]), views = [["Coach view", coach], ["client's app", her]];   // the two pages side by side: half the time
const usual = (width, size, hint) => (hint ? 17 : width <= 400 ? 20 : 22) * size, near = (a, b, by = 0.02) => Math.abs(a - b) <= by, HAIR = 0.016;   // a word longer than its box by more than this hair and the browser draws its "…"
const states = (o) => Object.entries(o.all).map(([k, boxes]) => { const [w, f, name] = k.split(" "); return { k, w: Number(w), f: Number(f), name, boxes: boxes.map(([says, cut, room, px, unit, hint, tall, label, foot, left, ufoot]) => ({ says, cut, room, px, unit, hint, tall, label, foot, left, ufoot })) }; });

test("a set's Weight and Reps boxes say every word whole, at every width and Text Size: Bodyweight, a long weight with its unit, a band's name, a hold's time, the ask \"Log weight\"; alone and in a superset, in the Coach view and in the client's app", () => {
  const SAYS = { bw: ["Bodyweight", "8"], grey: ["Bodyweight", "12"], kilos: ["102.5 kg", "8"], long: ["1002.5 kg", "8"], plus: ["BW+102.5", "8"], band: ["Purple band", "8"], sixteen: ["Heavy green band", "8"], ask: ["Log weight", "10"], hold: ["Bodyweight", "45 sec"], minutes: ["Bodyweight", "1200 sec"], walk: ["Bodyweight", "1200 m"], askHold: ["Bodyweight", "Log time"], pair: ["BW+102.5", "8", "25 kg", "8"], short: ["5 kg", "8"] };
  for (const [who, o] of views) {
    assert.ok(!o.error, who + ": " + o.error); const all = states(o); assert.strictEqual(all.length, 3 * 4 * 14, who);
    for (const { k, name, boxes } of all) { assert.deepStrictEqual(boxes.map((b) => b.says), SAYS[name], who + " " + k); for (const b of boxes) assert.ok(b.cut <= HAIR && b.room >= -HAIR, who + ", " + k + ": \"" + b.says + "\" is " + Math.max(b.cut, -b.room) + " points longer than its box"); }
  }
});
test("the words are the usual size wherever they fit, and only as much smaller as it takes where they do not, their unit with them", () => {
  for (const [who, o] of views) { let smaller = 0;
    for (const { k, w, f, boxes } of states(o)) for (const b of boxes) {
      const full = usual(w, f, b.hint); assert.ok(b.px <= full + 0.011, k); if (b.unit != null) assert.ok(near(b.unit / (15 * f), b.px / full, 0.002), who + ", " + k + ": \"" + b.says + "\", the unit's letters as much smaller as the number's");
      if (near(b.px, full, 0.011)) continue; smaller++; assert.ok(b.room <= 1, who + ", " + k + ": \"" + b.says + "\" leaves " + b.room + " points of its box empty at " + b.px);
    }
    assert.ok(smaller > 60, who + ": " + smaller + " of the boxes hold a word too long for the usual size"); assert.deepStrictEqual(states(o).filter((s) => s.f === 1 && s.w === 402).flatMap((s) => s.boxes).filter((b) => b.px !== usual(402, 1, b.hint)).map((b) => b.says), ["Heavy green band"], who + ": on a phone as wide as the owner's, at the usual Text Size, one word alone, which was cut there");
  }
});
test("a smaller word moves nothing: its box as tall, the label over it and the line it stands on where they are with a short word, its unit on that line", () => {
  for (const [who, o] of views) { const all = states(o), at = (w, f, name) => all.find((s) => s.w === w && s.f === f && s.name === name).boxes[0];
    for (const { k, w, f, boxes } of all) for (const b of boxes) {
      const as = at(b.hint ? 402 : w, f, b.hint ? "ask" : "short"), inside = (x) => [x.tall - 2 * x.label, x.foot - x.label], tall = Math.max(66, 20 + 1.2 * 13 * f + 1.2 * Math.max(...boxes.map((x) => usual(w, f, x.hint))));   // the label and the words, a grey ask smaller than a number: that one is held against one that fits
      assert.ok(near(b.tall, tall, 0.05), who + ", " + k + ": \"" + b.says + "\", the box " + b.tall + " points tall, not " + tall);
      assert.ok(inside(b).every((x, i) => near(x, inside(as)[i], 0.04)), who + ", " + k + ": \"" + b.says + "\", " + JSON.stringify([inside(b), inside(as)])); assert.ok(near(b.left, 0) && (b.ufoot == null || near(b.ufoot, 0)), who + ", " + k + ": \"" + b.says + "\", " + JSON.stringify([b.left, b.ufoot]));
    }
  }
});
test("the mark that keeps a smaller word's line is the full size itself, as the words' own rules write it, on a narrow phone and for a grey ask too: never worked back from the smaller size (a rounding of that made a box 1/64 of a point taller now and then in Safari's engine, which then said a ResizeObserver's loop was left on the page; check round 1)", () => {
  const css = fs.readFileSync(path.join(here, "../index.html"), "utf8"), sizes = (rule) => css.split("\n").map((l) => l.trim()).filter((l) => l.startsWith(".setlog .chip.stack .valrow" + rule + " {")).map((l) => /font-size: ([^;]+);/.exec(l)[1]);
  assert.deepStrictEqual([sizes(""), sizes(" .val.hint")], [["1.375rem", "1.25rem"], ["1.0625rem"]]); assert.deepStrictEqual([sizes(".tight .val::before"), sizes(".tight .val.hint::before")], [sizes(""), sizes(" .val.hint")]);
});
test("typed in and left: the box is the phone's own field meanwhile, its letters and its unit the usual size; left, the word is whole; a short one after it is as large as ever, and an emptied box asks again", () => {
  for (const [who, { typed }] of views) {
    assert.deepStrictEqual(typed.map((b) => (b.typing != null ? ["typing", b.typing, b.px] : b.says)), ["Bodyweight", ["typing", "BW", 27.28], ["typing", "BW+102.5", 27.28], "BW+102.5", "5 kg", "Log weight"], who);
    for (const b of typed) if (b.typing == null) assert.ok(b.cut <= HAIR && b.room >= -HAIR, who + ": \"" + b.says + "\""); assert.ok(typed[0].px < 24 && typed[3].px < 27.2, who); assert.deepStrictEqual([typed[4].px, typed[4].unit], [27.28, 18.6], who);
  }
});
test("while it is typed in, a box shows the whole text wherever there is room for it: 102.5 read \"02.5\" until the box was left, its field three digits wide whatever it held (13 Oct 2026 until v414); up to three digits nothing is changed", () => {
  for (const [who, { typing }] of views) { let long = 0; assert.strictEqual(Object.keys(typing).length, 3 * 3 * 11, who);
    for (const [k, [on, field, lacks, left, three, unit, room, style, unitThen, words, styleThen, onThen, moved]] of Object.entries(typing)) { const at = who + ", " + k + ": " + JSON.stringify([field, lacks, left, three, unit, room, style, unitThen, words]);
      assert.deepStrictEqual([on, onThen, left, styleThen], [true, false, 0, ""], at); assert.ok(room >= -HAIR - (unit == null ? 3 : 0), at + ": out of its box");
      if (/ 37\.5$/.test(k)) assert.notStrictEqual(style, "", at + ": as wide as three digits to a hair, so the caret needs a point more (one of it was cut in Safari's engine)");
      if (field <= three + 0.02) { assert.strictEqual(style, "", at); assert.ok(near(field, three) && lacks <= 0, at); continue; }   // three digits or fewer: the stylesheet's own field, as ever
      long++; assert.ok(/^width: calc\([\d.]+em \+ 3px\); margin-right: -3px; text-align: left;$/.test(style), at + ": it begins where it stands at rest, three points for the caret behind it"); if (room > 0.05) { assert.ok(lacks <= 0, at + ": " + lacks + " points of it are cut"); if (unit != null) assert.ok(near(unit, unitThen, 0.1), at + ": the unit moves as the box is left"); }
    }
    assert.ok(long > 50, who + ": " + long); const whole = Object.entries(typing).filter(([k]) => /^402 1 /.test(k) && !/Heavy/.test(k)); assert.ok(whole.length === 10 && whole.every(([, x]) => x[2] <= 0), who + ": on a phone as wide as the owner's, at the usual Text Size, every one but the sixteen letters is whole");
  }
});
test("tapped, a box's grey number stays where it stood, whole, its unit too; another Text Size while a number stands in the box, no key touched, cuts nothing either", () => {
  for (const [who, { greyTap, typedGrow }] of views) {
    assert.deepStrictEqual(greyTap.map((g) => [g.f, g.grey, g.value]), [[1, "12", ""], [1, "102.5", ""], [1.5, "12", ""], [1.5, "102.5", ""]], who);
    for (const { v, rest, on } of greyTap) { const at = who + ": " + JSON.stringify([v, rest, on]); if (v === "12") { assert.ok(on.style === "" && near(on.field, on.three), at); continue; } assert.ok(on.field >= rest.words - 0.05 && near(on.unit, rest.unit, 0.1) && on.left === 0 && /^width: [\d.]+em;$/.test(on.style), at + ": the caret stands on its end, as before"); }
    assert.deepStrictEqual(typedGrow.map((x) => x.lacks <= 0 && x.on && x.left === 0), [true, true, true, true], who + ": " + JSON.stringify(typedGrow)); assert.ok(typedGrow[1].field > 1.4 * typedGrow[0].field && near(typedGrow[3].field, typedGrow[0].field), who + ": " + JSON.stringify(typedGrow.map((x) => x.field)));
  }
});
test("a box tapped moves nothing but its own number: as tall as at rest, the label over it, its unit's line and all below it where they were (at the usual Text Size the label stepped 1 point up, at a larger one the box grew by up to 3.3 points and pushed the card down: until v414)", () => {
  for (const [who, { typing }] of views) for (const [k, x] of Object.entries(typing)) { const [tall, label, line, below] = x[12]; assert.ok([tall, label, line, below].every((d) => near(d, 0, 0.05)), who + ", " + k + ": the box, its label, its unit's line and what is below it move by " + JSON.stringify(x[12])); }
});
test("the ruler a typed text is measured with has the letters of the field it is typed in, on a narrow phone too", () => {
  const css = fs.readFileSync(path.join(here, "../index.html"), "utf8").split("\n").map((l) => l.trim()), of = (head) => css.filter((l) => l.startsWith(head)).map((l) => /font-size: ([^;]+);/.exec(l)[1]);
  assert.deepStrictEqual([of(".setlog .chip.stack.editing .valrow input {"), of(".sum-measure.typed {"), of(".setlog .chip.stack.editing .valrow input, .sum-measure.typed {")], [["1.375rem"], ["1.375rem"], ["1.25rem"]]);
});
test("Inter coming in while a word is being typed in a box: the field is as wide as the word in the new letters at once, not only from the next key on", () => {
  for (const [who, { greyGrow }] of views) { const at = who + ", a grey number, another Text Size: " + JSON.stringify(greyGrow); assert.ok(greyGrow.every((x) => x.on && x.left === 0 && /^width: [\d.]+em;$/.test(x.style)), at); assert.ok(near(greyGrow[1].field, 1.5 * greyGrow[0].field, 0.1) && near(greyGrow[2].field, greyGrow[0].field), at); }
  for (const [who, { lateTyped: [before, after] }] of views) { const at = who + ": " + JSON.stringify([before, after]); assert.ok(before.on && after.on && before.lacks <= 0, at); assert.ok(after.lacks <= 0 && after.field > 1.2 * before.field && after.left === 0, at); }
});
test("letters coming in scroll no field that holds up to three digits, or nothing yet: a rounding of its room moved 888 by a point at some widths in Safari's engine", () => { for (const [who, { lateShort }] of views) assert.deepStrictEqual(lateShort, { "": [true, 0], 8: [true, 0], 888: [true, 0], BW: [true, 0], "Heavy green ban": [true, 1] }, who); });
test("Inter coming in while a text longer than its box is being typed: its end stays in sight for one who types there; with the caret elsewhere in it, the field does not scroll", () => {
  for (const [who, { lateLong }] of views) { const at = who + ": " + JSON.stringify(lateLong), [end, middle, start] = lateLong; assert.ok(lateLong.every(([was, is]) => was[1] > 3 && is[1] > was[1] + 10 && was[2] === is[2] && was[3] === is[3]), at); assert.deepStrictEqual([end[0][0], end[1][0]], [end[0][1], end[1][1]], at); assert.deepStrictEqual([middle[0][0], middle[1][0], start[0][0], start[1][0]], [3, 3, 0, 0], at); }
});
test("a finished card's numbers are measured in their own letters after something was typed in a box: the two share one ruler", () => { for (const [who, { summary }] of views) assert.deepStrictEqual(summary, ["102.5", summary[2], summary[2]], who); });
test("a card opened again, and one drawn anew, are whole in the first frame they are seen in; no box is ever seen cut", () => {
  for (const [who, { opened, first }] of views) for (const [what, boxes] of [["opened", opened[0]], ["drawn", first[0]]]) { assert.ok(boxes.length >= 2 && boxes[0].says === "Bodyweight", who + ", " + what); for (const b of boxes) assert.ok(b.cut <= HAIR && b.room >= -HAIR, who + ", " + what + ": \"" + b.says + "\" cut by " + b.cut); }
});
test("the phone turned, the Text Size changed in its settings, Inter coming in late, with the workout open: the words are made to fit again, and are as large as before once there is room", () => {
  for (const [who, { turn, grow: { said: grow, once }, late, own }] of views) {
    assert.deepStrictEqual(once, [grow[1], grow[2]], who + ": another Text Size, the words made to fit in the very moment it comes, no frame painted with them cut");
    for (const boxes of [...turn, ...grow, ...late, own]) for (const b of boxes) assert.ok(b.cut <= HAIR && b.room >= -HAIR, who + ": \"" + b.says + "\" cut by " + Math.max(b.cut, -b.room));
    const px = (list) => list.map((boxes) => boxes.filter((b) => /^B/.test(b.says)).map((b) => b.px)); for (const [what, list, most] of [["turned", px(turn), [33, 33]], ["another Text Size", px(grow), [22, 22]]]) { assert.deepStrictEqual([list[0], list[2]], [most, most], who + ", " + what + ", then back"); assert.ok(list[1].every((x, i) => x < usual(what === "turned" ? 320 : 402, 1.5) && x > 15), who + ", " + what + ": " + list[1]); }
    const [before, after] = px(late); assert.ok(after.every((x, i) => x < before[i]), who + ": letters wider than those it was measured in, " + JSON.stringify([before, after]));
    assert.ok(own.length === 25 && own.some((b) => b.px < 20), who + ": the phone's own letters, no Inter at all");
  }
});
test("a word longer than its box by a hair is made smaller too, one that just fits is not; a screen reader is given the label, the word and the field, nothing for the mark that keeps the line's height", () => {
  for (const [who, { hair, heard }] of views) { assert.deepStrictEqual(hair, [false, true], who); assert.deepStrictEqual(heard, ["StaticText Weight", "StaticText Bodyweight", "textbox Weight in kg", "StaticText BW"], who + ", the last the field's own"); }
});
test("the boxes: no error on the page while their words are made to fit (a ResizeObserver's loop would say so)", () => { for (const [who, { errs }] of views) assert.deepStrictEqual(errs, [], who); });
