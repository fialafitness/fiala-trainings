// v338 check round 1 (lens "sheets", S1): a sheet holding words typed and not yet saved comes back from a pull, as an Apple sheet with unsaved changes
// does (UIKit isModalInPresentation); with nothing changed it closes as its dim does. The fingers play in their own process (sheets-typed-probe.mjs).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "sheets-typed-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("a flick down on a sheet with words typed in it brings it back with the words (Health & Safety's text, the instructions), never thrown away", () => {
  assert.deepStrictEqual([r.text.settled.open, r.text.left.words, r.text.saved], [true, "Metformin 500 mg twice a day, lisinopril 10 mg", "none"]);
  assert.deepStrictEqual([r.note.afterFirst.open, r.note.second.settled.open, r.note.note], [true, true, "Brace first."]);
});

test("Alternatives: a half-typed name is never saved by a pull (the sheet comes back with it in the field); with nothing changed, a flick still closes", () => {
  assert.deepStrictEqual([r.alt.settled.open, r.alt.alts, r.alt.field], [true, [], "Bulg"]);
  assert.strictEqual(r.noteUnchanged.settled.open, false);
});

test("v350 (his ask, 5 Dec 2026: \"if I close with x it works great if I close with swipe down keyboard hangs around for extra second or half\"): a pull that closes a sheet puts its keyboard away at the lift; a sheet holding typed words comes back with its keyboard still up", () => {
  assert.deepStrictEqual([r.noteUnchanged.settled.open, r.noteUnchanged.blurs], [false, 1]);
  assert.deepStrictEqual([r.text.left.open, r.text.left.blurs, r.alt.settled.open, r.alt.blurs], [true, 0, true, 0]);
});
