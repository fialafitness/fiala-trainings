// v364's check round 9 (checks-v316/v364/findings-r9/R9.txt): three places that are no menu, older than v364, where a double tap's second landed on
// the page shown by the first (round 8's kind): a workout's row on her page opened it and logged set 1 (R9-3), a day of the day picker moved the
// workout and logged a set or turned a sign on (R9-1; its Cancel and dim too), a row of the list sheet ("Also on", Move to) opened a workout and
// turned a ramp sign on (R9-2). Each now eats the second press (askEat). The test fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));

test("R9-1 to R9-3: a double tap on today's row on her page, on a day in Reschedule's days, and on a row of the \"Also on\" list does its pick once and nothing else: no set logged, the second tap eaten (402 by 874, two touches 110 ms apart)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r9-probe.mjs")], { encoding: "utf8", timeout: 150000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual(out.row, { view: JSON.stringify({ name: "client", id: "c1" }), preview: "Upper body, Start Workout", logged: 0, clicks: 1 }, "R9-3: her row opens its preview (v405), nothing pressed on it");
  assert.deepStrictEqual(out.begun, { view: JSON.stringify({ name: "training", id: "t1" }), preview: "", logged: 1, clicks: 1 }, "R9-3: with a set logged, the workout, nothing more logged");
  assert.deepStrictEqual(out.day, { moved: true, logged: 0, clicks: 1 }, "R9-1: Reschedule's day moves the workout, nothing else");
  assert.deepStrictEqual(out.list, { view: JSON.stringify({ name: "training", id: "t2" }), clicks: 1, signs: "" }, "R9-2: Also on opens Lower body, no sign turned on");
});
