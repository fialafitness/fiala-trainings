// v369 (the owner's iPhone, 10 Dec 2026, a screenshot of Exercise 3 opened for a look in his Client view: "Can we remove the line finish exercise 1
// first ... I think we don't need it and it will make the card shorter and cleaner", then "Get rid of it in all views", after the pictures in
// .claude/mockups/foot-wait-v369/): a card still to come, opened for a look in the client's look (her app, his Client view; his Coach view has no cards
// still to come), says nothing about which card to finish first. Start this exercise stands alone under its boxes; with the warmup unfinished, where
// nothing is offered, the card has no foot and ends under its boxes; a superset's last panel keeps 10 points to the card's edge, as at its sides (check
// round 1, R1-1: it ran into the edge). In headless Chrome (foot-wait-v369-probe.mjs, a 402-point phone). All fail on v368; the third on round 1's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "foot-wait-v369-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("his screenshot's case, his Client view: Exercise 3 opened for a look while Exercise 2 is under way says nothing about finishing Exercise 2 first; Start this exercise stands alone under its boxes", () => {
  const r = ok(P(), "his");
  assert.deepStrictEqual([r.client, r.folded, r.peek], [true, true, true], "a card still to come, folded, then opened for a look in the client's look");
  assert.strictEqual(r.lines, 0, "no line"); assert.ok(!/\bfirst\b/i.test(r.text), "no words about finishing another first: " + JSON.stringify(r.text));
  assert.deepStrictEqual([r.starts, r.footShows], [["Start this exercise"], ["start-now"]], "Start this exercise, alone in the card's foot");
});

test("the warmup not done yet (nothing to offer): no line either, and no empty foot where it was: the card ends under its boxes, 16 points and its edge, as at its sides", () => {
  const r = ok(P(), "warm");
  assert.deepStrictEqual([r.client, r.folded, r.peek], [true, true, true]);
  assert.strictEqual(r.lines, 0, "no line"); assert.ok(!/\bfirst\b/i.test(r.text), JSON.stringify(r.text));
  assert.deepStrictEqual([r.starts, r.foot], [[], false], "nothing to tap, and no foot");
  assert.ok(r.under >= 15 && r.under <= 18, "the card ends under its boxes: " + r.under);
});

test("the same with a superset (check round 1, R1-1): no foot, and its last exercise ends as far from the card's edge as at its sides (it ran into the edge; v369: its panel 10 points from the edge; v393, no panels: its words and boxes 16)", () => {
  const r = ok(P(), "superset");
  assert.deepStrictEqual([r.client, r.folded, r.peek, r.lines, r.starts, r.foot], [true, true, true, 0, [], false], JSON.stringify(r));
  assert.ok(r.panel && r.panel.n === 2, "two exercises (each on its panel until v393, on the card since): " + JSON.stringify(r.panel));
  assert.ok(Math.abs(r.panel.below - r.panel.side) <= 1 && r.panel.side >= 8, "the last panel as far from the card's edge as from its sides: " + JSON.stringify(r.panel));
});
