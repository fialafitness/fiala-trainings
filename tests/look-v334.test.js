// v334 (Finish early on a superset, tri-set or giant set: stop some exercises and keep going, or skip the whole set): the sheet's buttons one
// size, so nothing moves when Finish selected comes in at the first tick (since v340 words stand in its place until then, at its height); its list
// of the card's exercises with their sets; the card going on with the stopped exercises greyed at half. finish-part.test.js drives the sheet in
// stand-in elements and pins the CSS as text. Here headless Chrome lays out the real sheet and card (look-v334-probe.mjs, a made-up client).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v334-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());

test("v334: Finish early on a giant set lists its four exercises with their sets; the first tick brings Finish selected, as tall and wide as Skip giant set, and Skip stays exactly where it was, the cross in the card's corner (it was a Cancel under them until 30 Dec 2026)", () => {
  assert.ok(!P.error, P.error); assert.ok(P.opened, "the sheet");
  assert.deepStrictEqual(P.list.map((x) => x.replace(/^[A-D]/, "")), ["Romanian Deadlift2 of 3", "Walking Lunge2 of 3", "Step-Up2 of 3", "Plank2 of 3"]);
  const by = (a, id) => a.find((b) => b.id === id);
  const go = by(P.after, "esGo"), skip = by(P.after, "esSkipAll");
  assert.ok(go && skip, "Finish selected and Skip giant set");
  assert.deepStrictEqual([go.box.w, go.box.h], [skip.box.w, skip.box.h], "one size");
  assert.deepStrictEqual(skip.box, by(P.before, "esSkipAll").box, "Skip giant set: nothing moved"); assert.deepStrictEqual([by(P.after, "esKeep").box.w, by(P.after, "esKeep").box.h], [44, 44], "the cross");
});

test("v334: after Finish 2 & keep going, the two stopped exercises are greyed at half (their line saying what they did stays), the one still going is not", () => {
  assert.ok(!P.error, P.error);
  const [a, b, c] = P.rows;
  for (const r of [a, b]) { assert.ok(r.out, r.id + ": stopped"); assert.ok(r.opacity.length && r.opacity.every((o) => o === "0.5"), r.id + ": at half " + r.opacity); }
  assert.ok(!c.out && c.opacity.every((o) => o === "1"), "Step-up goes on");
});
