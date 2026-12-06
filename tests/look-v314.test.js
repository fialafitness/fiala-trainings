// v314 (his picks, 17 Nov 2026): Reorder from a workout's "…": its folded cards grey (his pick: not the finished green), a card held lifted in
// the app's purple, an exercise held inside its superset solid (the v314 review: it was see-through over the rows it passed), the + of the bar
// out of the way; and the check round: a card numbered in words ran out of its column. Only the CSS was pinned as text. Here headless Chrome
// lays out the real page, light and dark, a finger holding a card and an exercise, and a 320-point phone (look-v314-probe.mjs, made-up people).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v314-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

test("v314: Reorder's folded cards are grey (Apple's grey fill, a 1-point outline in its tertiary grey), light and dark; the bar's + is hidden", () => {
  assert.ok(!P.error, P.error);
  for (const m of ["light", "dark"]) {
    const x = P[m]; assert.ok(x && !x.error && (m === "dark" || x.started), m + ": Reorder on: " + JSON.stringify(x).slice(0, 200));
    assert.ok(x.cards.length === 3, m + ": three cards");
    for (const c of x.cards) assert.deepStrictEqual([c.bg, c.edge, c.width], [x.tint, x.edgeWant, "1px"], m);
    assert.strictEqual(x.dock, "hidden", m + ": the + out of the way");
  }
  assert.deepStrictEqual([P.light.tint, P.light.edgeWant, P.dark.tint, P.dark.edgeWant], ["rgba(120, 120, 128, 0.07)", "rgba(60, 60, 67, 0.3)", "rgba(120, 120, 128, 0.12)", "rgba(235, 235, 245, 0.3)"], "Apple's greys");
});

test("v314: a card held by a finger lifts solid with the app's purple outline; an exercise held inside its superset is solid too, outlined in purple (never see-through over the rows it passes)", () => {
  assert.ok(!P.error, P.error); const x = P.light;
  assert.deepStrictEqual(x.heldCard, { bg: x.card, edge: x.brand }, "the held card");
  assert.ok(x.heldEx && /Seated row/.test(x.heldEx.name), "the held exercise");
  assert.strictEqual(x.heldEx.bg, x.card, "solid");
  assert.ok(x.heldEx.shadow.startsWith(x.brand + " 0px 0px 0px 1.5px inset"), "outlined in purple");
});

test("v314 (the check round): on a 320-point phone a card numbered in words (\"Finisher circuit\") wraps in its column: never over the exercise's name, never out of its card", () => {
  assert.ok(!P.error, P.error); const n = P.narrow; assert.ok(Array.isArray(n), JSON.stringify(n));
  const w = n.find((b) => b.lab === "Finisher circuit"); assert.ok(w, "the card in words");
  for (const b of n) { assert.ok(b.labBox.r <= b.nameBox.x - 0.5, b.lab + ": left of the name"); assert.ok(b.labBox.x >= b.card.x && b.labBox.r <= b.card.r, b.lab + ": inside its card"); assert.ok(!b.labOver, b.lab + ": nothing cut"); }
  assert.ok(w.labBox.h > 30, "its words on two lines");
});
