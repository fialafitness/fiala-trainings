// The client's tempo line and the reps' signs (his asks and picks of 23 to 26 Dec 2026, the pictures in .claude/mockups/rep-signs/, his "Build it" of
// 27 Dec). The signs, the arrow "Add weight each set" and the pyramid "Fewer reps, more weight", sit in a purple circle, so they look like something to
// tap ("can we make them purple so it's clearer they can click on it"; "I do like the circle"). The tempo is one line of plain grey words, the seconds
// first ("could it be switched to 1s Hold instead of Hold 1s"), never two lines ("I don't want two lines"), with nothing to tap ("we dont need the
// buble at all"); on a phone narrower than an iPhone mini "the symbols without the circle". Read off the real page in headless Chrome
// (tempo-line-probe.mjs, and tempo-late-probe.mjs for a first open whose Inter comes late); all but the page with no error fail on v395, which drew the
// symbols in grey circles and a small sign in the words' colour. The sign in the coach's preview, no button, is as it was (ramp.test.js).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let R = null; const get = () => { if (!R) { R = JSON.parse(execFileSync(process.execPath, [path.join(here, "tempo-line-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop()); } assert.ok(!R.error, R.error); return R; };
const WORDS = ["3s Down • 1s Hold • 2s Up • 1s Hold", "3s Down • 1s Hold • Fast Up • 1s Hold", "3s Down • 1s Up", "3s Down • Fast Up", "Fast Down • 1s Hold • Fast Up • 1s Hold", "Fast Down • 2s Up"];
const SMALL = [["3s 1s 2s 1s", "down hold up hold"], ["3s 1s fast 1s", "down hold up hold"], ["3s 1s", "down up"], ["3s fast", "down up"], ["fast 1s fast 1s", "down hold up hold"], ["fast 2s", "down up"]];
const SAY = ["3 seconds down, 1 second hold at the bottom, 2 seconds up, 1 second hold at the top", "3 seconds down, 1 second hold at the bottom, fast up, 1 second hold at the top", "3 seconds down, 1 second up", "3 seconds down, fast up", "fast down, 1 second hold at the bottom, fast up, 1 second hold at the top", "fast down, 2 seconds up"];

test("tempo: from an iPhone mini's width up it is one line of words, the seconds first; X or 0 is Fast, a hold of none is left out; no symbol, no circle, nothing to tap", () => {
  const { words } = get();
  for (const w of [402, 375]) WORDS.forEach((said, i) => { const l = words[w][i];
    assert.strictEqual(l.seen, said, w + " points wide"); assert.deepStrictEqual([l.lines, l.plain, l.button, l.start], [1, true, false, 0], said + " at " + w + ": one line, no box or circle, no button, in line with the reps above");
    assert.ok(l.signs.every((s) => s === "none"), "no symbols beside the words"); assert.ok(l.spare >= -0.05, "inside the card: " + l.spare); assert.ok(l.gap >= 11.95 && l.gap <= 22.05, "12 to 22 points between two words, its bullet in the middle: " + l.gap); });
});
test("tempo: narrower than an iPhone mini it is the symbols and the seconds, with no circle and no bullet", () => {
  const { words } = get();
  for (const w of [374, 320]) SMALL.forEach(([said, signs], i) => { const l = words[w][i];
    assert.strictEqual(l.seen, said, w + " points wide"); assert.strictEqual(l.signs.join(" "), signs, "an arrow down, two bars for a hold, an arrow up"); assert.deepStrictEqual([l.lines, l.plain, l.button], [1, true, false]);
    assert.deepStrictEqual([l.gap, ...l.sym], [18, -2, ...signs.split(" ").map(() => 4)], "18 between two parts, 4 between a symbol and its seconds, the first arrow's own edge under the words above"); });
});
test("tempo: VoiceOver hears one sentence, the same on every phone; \"Controlled\" still reads Controlled tempo, and Normal, none or a code of another shape shows nothing", () => {
  const { words } = get();
  for (const w of [402, 375, 374, 320]) { SAY.forEach((s, i) => { assert.strictEqual(words[w][i].say, "Tempo: " + s); assert.strictEqual(words[w][i].hush, true, "the pieces in sight are not read one by one"); assert.strictEqual(words[w][i].veil, "0", w + ": the sentence itself is never drawn over them (check round 3, D-1)"); assert.deepStrictEqual(words[w][i].touch, ["Tempo: " + s], w + ": a finger anywhere on the line finds the sentence (check round 2, C-1: in Chrome it found nothing, the sentence a point square at the line's edge; Safari found it either way)"); });
    assert.strictEqual(words[w][6].seen, "Controlled tempo"); assert.deepStrictEqual(words[w].slice(7), [null, null, null]); }
});
test("tempo: the line is the secondary grey, light and dark, under the reps' own ink", () => {
  const { colors } = get(); for (const m of ["light", "dark"]) { assert.strictEqual(colors[m].line, colors[m].want, m); assert.notStrictEqual(colors[m].line, colors[m].reps, m + ": quieter than the reps"); assert.deepStrictEqual(colors[m].dot, colors[m].wantDot, m + ": the bullets smaller, and quieter still"); }
});
test("tempo: never two lines and never past the card, on every width and Text Size, alone and in a superset; the line's height is its own (22 at the usual size), and at the usual size only an iPhone mini's longest line is a hair smaller", () => {
  const { fit } = get(); assert.strictEqual(fit.length, 9 * 2 * 5 * 6);
  for (const [at, lines, spare, tall, px, share, gap] of fit) { assert.strictEqual(lines, 1, at + ": one line"); assert.ok(spare >= -0.05, at + ": inside the card, " + spare); assert.strictEqual(tall, 1.375, at + ": no taller"); assert.ok(px >= 13, at + ": letters of " + px); assert.ok(gap >= (parseInt(at) < 375 ? 9.95 : 11.95), at + ": the parts kept apart, " + gap);
    if (/ 16 /.test(at)) assert.ok(share >= (/^375 superset/.test(at) ? 0.95 : 1), at + ": the usual Text Size at its whole size, " + share); }
});
test("tempo: a phone turned, a Text Size changed or a late typeface with the workout open: the line follows, on one line, its letters whole again where there is room", () => {
  const { turn, grow, late } = get();
  assert.deepStrictEqual(turn.map((t) => t.seen), ["fast 1s fast 1s", "Fast Down • 1s Hold • Fast Up • 1s Hold", "fast 1s fast 1s"], "upright, on its side, upright again");
  assert.deepStrictEqual([turn[1].px, turn[1].fit], [22.5, ""], "on its side: room for the words at their whole size"); assert.strictEqual(turn[2].px, turn[0].px);
  assert.ok(grow[1].px > grow[0].px && grow[1].fit !== "" && grow[1].spare >= -0.05, "the largest Text Size: larger, and made to fit: " + JSON.stringify(grow[1])); assert.deepStrictEqual(grow[2], grow[0], "and back");
  assert.ok(late[1].px < late[0].px && late[1].spare >= -0.05, "a wider typeface come late: made to fit again, " + JSON.stringify([late[0].px, late[1].px, late[1].spare]));
  for (const x of [...turn, ...grow, ...late]) assert.strictEqual(x.lines, 1);
});
test("tempo: with no Inter at all (its server out of reach) the line still fits, in the phone's own letters (review A: up to 10.6 points past its room at the largest Text Size, measured once)", () => {
  const { own } = get(); assert.strictEqual(own.length, 5 * 2 * 3 * 4); for (const [at, lines, spare, px] of own) { assert.strictEqual(lines, 1, at); assert.ok(spare >= -0.05, at + ": inside its room, " + spare); assert.ok(px >= 12.5, at + ": letters of " + px); }
});
test("tempo: a first open whose Inter comes after the workout is drawn, asked for before main.js ran: the line is made to fit again (review A: 20 points past its room at the largest Text Size)", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "tempo-late-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop()); assert.ok(!r.error, r.error);
  assert.ok(r.before.asked !== null && r.before.asked < r.before.listening, "Inter asked for before the app was there to hear it, as on a real first open: " + JSON.stringify(r.before)); assert.strictEqual(r.before.status, "loading", "still on its way as the workout is drawn"); assert.strictEqual(r.after.inter, true, "then in");
  for (const l of [...r.before.lines, ...r.after.lines]) { assert.strictEqual(l.lines, 1); assert.ok(l.spare >= -0.05, "inside its room: " + JSON.stringify(r)); }
  assert.notDeepStrictEqual(r.after.lines, r.before.lines, "measured again in Inter");
  for (const at of ["before", "after"]) { assert.deepStrictEqual(r[at].lifts.map((l) => l.words), ["BW+12.5 kg \u00d7 12", "BW+12.5 kg \u00d7 12"]); for (const l of r[at].lifts) assert.ok(l.spare >= 0, "Last time and Best under the boxes, " + at + ": never cut, " + JSON.stringify(l)); } assert.notDeepStrictEqual(r.after.lifts, r.before.lifts, "measured again in Inter too");
  for (const at of ["before", "after"]) { assert.strictEqual(r[at].boxes[0].words, "Bodyweight"); for (const l of r[at].boxes) assert.ok(l.spare >= 0, "what a set's boxes say, " + at + ": never cut, " + JSON.stringify(l)); } assert.ok(r.after.boxes[0].px < 30 && r.after.boxes[0].px !== r.before.boxes[0].px, "measured again in Inter too: " + JSON.stringify([r.before.boxes[0], r.after.boxes[0]]));
});
test("the reps' signs: a purple circle of 20 points, 18 on a card still to come, the glyph in its middle; the same in a superset and on a small phone; no card is taller for it", () => {
  const { signs, bigSign } = get();
  for (const [k, s] of Object.entries(signs)) {
    for (const [what, o, d, gap] of [["open", s.open, 20, 6], ["still to come", s.ahead[0], 18, 5], ["a superset still to come", s.ahead[1], 18, 5], ["a superset, A", s.pair[0], 20, 6], ["a superset, B", s.pair[1], 20, 6]]) {
      const at = k + ", " + what + ": " + JSON.stringify(o);
      assert.deepStrictEqual([o.w, o.h, o.round, o.gap], [d, d, "50%", gap], at); assert.ok(o.ring >= 1 && o.color === s.brand && o.line === s.brand && o.color !== o.word, "the app's purple, not the words' colour: " + at);
      assert.deepStrictEqual(o.middle, [0, 0], at); assert.ok(o.glyph[0] === o.glyph[1] && o.glyph[0] >= d * 0.45 && o.glyph[0] <= d * 0.6, "the glyph about half of it: " + at); assert.ok(Math.abs(o.off) <= 1, "on the words' own line: " + at); }
    assert.deepStrictEqual([s.tall, s.pairTall], [s.bare, s.pairBare], k + ": as tall as with no sign");
  }
  assert.deepStrictEqual([bigSign.open.w, bigSign.open.h, bigSign.ahead.w, bigSign.ahead.h], [30, 30, 27, 27], "it grows with the Text Size, still round");
});
test("the reps' signs: a phrase too long for its line takes its last word down with the circle, never the circle alone (the largest Text Size on a narrow phone; review B-1)", () => {
  const { pairEnds, foldEnds } = get(); for (const [what, e] of [["a superset at 344", pairEnds], ["folded at 320", foldEnds]]) assert.deepStrictEqual(e, { lines: 2, beside: true, words: "8-12 reps per side" }, what);
  assert.strictEqual(get().longEnd.length, 4); for (const x of get().longEnd) assert.ok(x <= 0.05, "a long last word still breaks at its hyphens, never past the card: " + get().longEnd);
  const { short, long } = get().narrow; assert.ok(short.widths > 150 && long.widths > 100, JSON.stringify(get().narrow)); assert.deepStrictEqual([short.alone, short.past], [0, 0], "\"alternating\" keeps its circle at every width"); assert.strictEqual(long.past, 0, "a word of more than 12 letters: nothing past the card"); assert.ok(long.alone > 0, "its circle goes on alone where it has to");
});
test("the coach's Client view shows both as hers; his Coach view keeps his own box of tiles, with no sign", () => {
  const { mine } = get();
  assert.strictEqual(mine.client.line.seen, WORDS[0]); assert.strictEqual(mine.client.sign.w, 20);
  assert.deepStrictEqual(mine.coach, { words: false, parts: 0, tiles: ["Lower", "Bottom pause", "Lift", "Top pause"], sign: false });
});
test("the swipe back to a workout from a message opened over it, his Client view and her app, the Text Size changed since its picture was taken: the tempo lines under the finger are already as the page lands (check round 2, C-2: up to 67 points past their room until it landed)", () => {
  const { swipe } = get(); assert.deepStrictEqual(swipe.map((s) => s.at), [["m1", "training/t1/////||"], ["m2", "training/t1/////||"], ["vPost", "training/sw3/////||"]], "from the other client's page, or her coach's message, the workout next");
  for (const s of swipe) { assert.ok(s.landed.length === 2 && s.landed.every(Array.isArray), "two tempo lines, their parts: " + JSON.stringify(s)); assert.deepStrictEqual(s.picture, s.landed, JSON.stringify(s)); for (const [spare] of s.landed) assert.ok(spare >= -0.05, "inside its room"); } assert.notDeepStrictEqual(swipe[0].landed, swipe[1].landed, "two Text Sizes");
  for (const s of swipe) { assert.deepStrictEqual(s.lifts, s.liftsLanded, "Last time and Best (\"BW+12.5 kg \u00d7 12\") under the finger as they land"); assert.ok(s.lifts.length === 2 && s.lifts.every(([spare]) => spare === 0), "and whole (up to 37 points of them were cut until the page landed): " + JSON.stringify(s.lifts)); } assert.notDeepStrictEqual(swipe[0].lifts, swipe[1].lifts, "two Text Sizes");
  for (const s of swipe) { assert.deepStrictEqual(s.boxes, s.boxesLanded, "what a set's boxes say (\"Bodyweight\") under the finger as it lands"); assert.ok(s.boxes.length === 4 && s.boxes.every(([spare]) => spare === 0), "and whole: " + JSON.stringify(s.boxes)); } assert.notDeepStrictEqual(swipe[0].boxes, swipe[1].boxes, "two Text Sizes");
});
test("the tempo line: no error on the page while it is made to fit (a ResizeObserver's loop would say so)", () => { assert.deepStrictEqual(get().errs, []); });
