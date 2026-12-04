// v338 check round 1 (lens "sheets", S3): a list on a sheet that came to rest at its top while a finger was pulling the sheet settles there once
// every finger is up (as the preview's list does: pvCount), so a later pull from it moves the sheet. Fingers in sheets-settle-probe.mjs.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "sheets-settle-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("a list that came to rest at its top under a pull settles after the lift, and a pull from it then moves and closes the sheet", () => {
  assert.strictEqual(r.later.moved, false);
  assert.deepStrictEqual([r.pullFromList.during.transform, r.pullFromList.settled.open], ["translate3d(0,330px,0)", false]);
});
