// Check round 48: v355's chips carry a mark before the name ("✓ " finished, "✕ " missed, the Skip symbol skipped: index.html's
// .day-ev-t::before), outside the Range fitChips measured. A name that fit alone but not with its mark was cut mid-letter with no fade:
// "✓ Workc", "✕ Worko" on his 402-point phone (Chrome, the real page). Now the words' right edge is measured (cal-r48-probe.mjs).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "cal-r48-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("round 48: a chip whose mark and name together run past it fades (finished, skipped and missed \"Workout\", finished \"Glutes\" on a 402-point phone); a plain \"Workout\" (0.38 over, a point's grace) and a finished \"Legs\" stay whole", () => {
  assert.deepStrictEqual(r.month402, { "done Workout": true, "skip Workout": true, "miss Workout": true, "plan Workout": false, "done Legs": false, "done Glutes": true });
});

const r47 = JSON.parse(execFileSync(process.execPath, [path.join(here, "cal-r47-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
test("round 48: her app, a day whose two workouts are both filed missed (or skipped): the day's own tap (Enter, VoiceOver) lists both, as before round 47's F3; it opened only the later-made one, the second chip", () => {
  assert.deepStrictEqual(r47.dayTap.herTwoFiled, { day: "M1, missed; M2, missed", made: 0, madeOn: null, preview: null, listed: ["m1", "m2"] });
});
