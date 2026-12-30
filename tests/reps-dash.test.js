// The dash is back in the row over the number pad (his ask, 29 Dec 2026: "Can we add the "-" back into the keyboard when I am adding reps for clients in my coaches view"): the plan's reps box,
// Coach view, alone. The row had it until 22 Oct 2026. The page plays in reps-dash-probe.mjs (the real page, headless Chrome, real taps). Every page test here fails on v404, which has no such key.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { measurePlan, planNumber } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const play = (w) => JSON.parse(execFileSync(process.execPath, [path.join(here, "reps-dash-probe.mjs"), String(w)], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const r = play(402), small = play(375);
const box = (value, at) => [value, at, value, true];                 // what the box shows, where its cursor stands, what the workout keeps, the box still in use

test("the dash of a range is the first key beside Aa over the plan's reps, as narrow as Aa, named Dash; every key whole on a 402 and a 375-point screen; no other box has it", () => {
  for (const o of [r, small]) {
    assert.ok(!o.error, o.error);
    assert.deepStrictEqual([o.row.keys, o.row.name], [["\u2013", "/ side", "sec", "m"], "Dash"]);
    assert.deepStrictEqual([o.row.w[1], o.row.h[1]], [o.row.w[0], o.row.h[0]], "the size of Aa"); assert.deepStrictEqual([o.row.over, o.row.out, o.row.touch], [0, 0, false], "nothing cut, nothing over another key");
    assert.deepStrictEqual(o.others, { weight: [true, 0], reps: [true, 0], rest: [true, 0], tempo: [true, 0] }, "a set's own boxes, the rest and the tempo: no dash");
  }
});
test("no key's words ever run out of it, on a 320-point screen at the largest Text Size either: there the row slides sideways; from 375 points on it fits at every Text Size", () => {
  for (const [k, z] of Object.entries(r.sizes)) { assert.ok(z.air >= 3, k + ": " + JSON.stringify(z)); if (!k.startsWith("320")) assert.strictEqual(z.slides, 0, k); assert.ok(Math.min(...z.widths) >= 46, k + ": no key under Aa's width, " + z.widths); }
  assert.deepStrictEqual([Object.keys(r.sizes).length, r.sizes["402/16"].widths.slice(2).every((w) => w >= 58), r.sizes["320/24"].slides > 0], [6, true, true], "sec and m as wide as ever where there is room");
});
test("8, dash, 10 reads 8\u201310 in the box and in the workout; the dash goes after the number, ahead of a side or a unit already there, and between two digits where the cursor stands", () => {
  assert.deepStrictEqual(r.range, box("8\u201310", 4)); assert.deepStrictEqual(r.two, box("12\u201315", 5));
  assert.deepStrictEqual(r.side, box("8\u201310 / side", 4), "8, / side, dash, 10"); assert.deepStrictEqual(r.sideAfter, box("8\u201310 / side", 11), "8, dash, 10, / side");
  assert.deepStrictEqual(r.sec, box("30\u201345 sec", 5), "30, sec, dash, 45"); assert.deepStrictEqual(r.secAfter, box("30\u201345 sec", 9), "30, dash, 45, sec");
  assert.deepStrictEqual(r.words, box("8\u201310 reps", 4)); assert.deepStrictEqual(r.between, box("8\u201310", 2), "810 with the cursor after the 8");
  assert.deepStrictEqual(r.gap, [box("30\u201345 sec", 5), box("40\u201360 m", 5), box("8\u201310 / side", 4)], "the cursor right before the unit: its space stays");
});
test("a second tap on the dash writes no second one, a word gets none, and with no number the box stays empty; a pyramid takes one after each number", () => {
  assert.deepStrictEqual(r.twice, box("8\u201310", 4)); assert.deepStrictEqual(r.amrap, box("AMRAP", 5)); assert.deepStrictEqual(r.none, box("", 0));
  assert.deepStrictEqual(r.typed, box("8-10\u2013", 5), "8-10, typed by hand, then a dash: 8-10-6 can follow");
  assert.deepStrictEqual([r.beside, r.besideTyped], [box("8\u201310", 2), box("8 - 10", 3)], "the cursor right before a dash: it goes past it, no second one"); assert.deepStrictEqual(r.over, box("8\u201310", 2), "the dash itself selected");
  assert.deepStrictEqual(r.picked, [box("8\u201312", 2), box("8\u201310", 2)], "what is selected right before a dash goes, as with any key"); assert.deepStrictEqual(r.dot, [box("8\u201310", 4), box("8\u201310", 4), box("30\u201345 sec", 5), box("2.5\u20133", 5), box("8\u201310", 2), box("8\u20139.5", 2), box("8\u2013", 2)], "a point or a comma after the number is no part of it, one inside it is; right before a dash already there too");
});
test("typed fast: a number the phone's keypad hands over just after the tap on the dash still gets it (810 before), in an empty box and over a number selected whole; one typed later is a new number", () => {
  assert.deepStrictEqual(r.late, box("8\u201310", 4)); assert.deepStrictEqual(r.lateTwice, box("8\u201310", 4), "two taps, one dash"); assert.deepStrictEqual(r.lateOver, box("8\u201310", 4));
  assert.deepStrictEqual(r.late200, box("8\u201310", 4), "a fifth of a second after the tap still in time"); assert.deepStrictEqual(r.afterwards, box("810", 3), "a third of a second later nothing waits for it any more");
  assert.deepStrictEqual(r.ownKey, box("8 / side", 8), "the row's own key ends the wait and gets no dash");
});
test("a plan with the key's dash is read as with the hyphen typed by hand: reps, a hold, a carry, and the grey number in a set's box", () => {
  for (const s of ["8-10", "12-15 / side", "30-45 sec", "1-2 min", "20-40 m", "8-10 reps"]) { const d = s.replace("-", "\u2013"); assert.deepStrictEqual([measurePlan(d), planNumber(d)], [measurePlan(s), planNumber(s)], d); }
});
