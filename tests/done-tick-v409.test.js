// v409 (his ask, 29 Dec 2026: "if I click reorder in the right corner it says done ... its not consistent with my new way ... it should be a checkmark
// in the circled button just like apple does it"; after the picture .claude/mockups/done-checkmark/, "Keep the note grey"): Done in the bar is the
// cards' purple round tick on every page that has it. Fails on v408, which wrote the word.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...a) => JSON.parse(execFileSync(process.execPath, [path.join(here, "done-tick-v409-probe.mjs"), ...a], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

for (const [width, look] of [["402", "light"], ["402", "dark"], ["320", "light"]]) test(`Done is the purple round tick in Reorder (a workout in both views, Clients, Templates) and on an exercise's page, and still ends each; a private note's stays grey (${width} points, ${look})`, () => {
  const r = run(width, look); assert.strictEqual(r.error, undefined, r.error);
  for (const k of ["workout", "client-view", "clients", "templates", "exercise"]) {
    const b = r[k];
    assert.deepStrictEqual([b.box.w, b.box.h, b.right, b.round, b.purple, b.ink, b.words, b.name, b.tick], [44, 44, 16, "50%", true, "rgb(255, 255, 255)", "", "Done", 22], k + ": the cards' tick, 16 from the edge");
    assert.deepStrictEqual([b.onTop, b.clear, b.wide, b.ends], [true, true, true, true], k + ": in reach, clear of Back and Saved, and a tap on it ends the page's mode");
  }
  assert.deepStrictEqual([r.note.box.w, r.note.purple, r.note.name], [44, false, "Done"], "his pick: the note's tick as it was");
});
