// v338 check round 1 (lens "sheets", S2): a finger the day picker's months have taken (sideways first) is theirs alone: the sheet never follows it
// down too, nor closes on it; straight down, the sheet's pull is as before. The fingers play in their own process (sheets-dp-probe.mjs).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "sheets-dp-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("the day picker: a 45-degree swipe the months took slides the months only (the sheet stays, at a flick's speed too); straight down still closes it", () => {
  assert.deepStrictEqual([r.diag.mid.sheet, r.diag.during.sheet, r.diag.after.open, r.diag.after.month], ["", "", true, "2026-11"]);
  assert.deepStrictEqual([r.flick.during.sheet, r.flick.after.open, r.flick.after.month], ["", true, "2026-11"]);
  assert.strictEqual(r.down.open, false);
});
