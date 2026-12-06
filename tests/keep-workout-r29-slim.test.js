// Round 29 (lens dat3, F7): Delete client with no signal, for a client with a long history. v2's goneHow carried each deleted workout's whole copy
// (`mine`) and the short queue (v324) kept it, so the short queue no longer fitted: the last queue that fitted stayed (part of the deletions), the bar
// said the device was not saving, and after a relaunch she came back with most of her workouts. The real code in keep-workout-r29-slim-probe.mjs. Made-up people.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "keep-workout-r29-slim-probe.mjs")], { encoding: "utf8", timeout: 240000, env: { ...process.env, N: "520" } }).trim().split("\n").pop());
test("(round 29, F7) Delete client with no signal, 520 workouts of hers: the short queue keeps every deletion (not each workout's whole copy), the bar says nothing, and after a relaunch and the signal back she and all of them are gone", () => {
  assert.deepStrictEqual([r.deleted.slim, r.deleted.gone, r.deleted.queueFull, r.deleted.status], [true, 522, false, "Saved"]);   // (v351: and her gym, deleted by its id though this device holds none)
  assert.deepStrictEqual(r.relaunched, { deleting: 522, clientBack: false, workoutsHere: 0 });
  assert.deepStrictEqual(r.afterSync, { clientShown: false, workoutsShown: 0, onServer: 0 });
});
