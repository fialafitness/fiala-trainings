// v365's check round 11 (checks-v316/v365/findings-r11/R11.txt), R11-1: round 10's mark (noteWait's `start`) went also on closed days an older device had
// left running past a start it wrote (v364 has no closed days: its Starts > Today, an earlier start, a switch to Sessions or None), so his next Ends or Plan
// pop-up pick on a v365 device hid days her app was open, today's and the next, for good and with no Missed news. The mark now goes only on days the plan
// before the change kept closed; and the package builder's move of her start (round 5, R5-1) is noted as Starts notes one, so closed days it moves inside
// stay closed. Fails on the build before the fix. Run in Los Angeles's zone in its own process, so every zone run reads it alike. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo; const run = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r11-probe.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, TZ: "America/Los_Angeles" } }).trim().split("\n").pop()));
const ALL = ["D-1 before", "D0 today", "D1", "D2", "D3"];

test("R11-1: v364's Starts > Today over her closed days, then Ends or the Plan pop-up's pick on a v365 device: today's and the next days' workouts stay hers", () => {
  const o = run(); assert.strictEqual(o.today, o.la);
  for (const k of ["a", "b"]) assert.deepStrictEqual({ marked: o[k].marked, her: o[k].her }, { marked: false, her: ALL }, k + ": " + JSON.stringify(o[k]));
});

test("R11-1: v364 moved her start a day earlier, still ahead, then Ends on a v365 device: her first day's workout stays hers, the days still closed stay hidden", () => {
  const o = run(); assert.deepStrictEqual(o.c.her, ["D-1 before", "D2", "D3"], JSON.stringify(o.c));
});

test("R11-1: v364 switched her to 10 Sessions or None over her closed days, then a v365 device picks a Time package starting today: today's and the next days' are hers", () => {
  const o = run(); for (const k of ["d_sess", "d_none"]) assert.deepStrictEqual({ marked: o[k].marked, her: o[k].her }, { marked: false, her: ["D0 today", "D1", "D2", "D3"] }, k + ": " + JSON.stringify(o[k]));
});

test("R11-1: the package builder moves her start to the stretch she is in, which began on one of her closed days: those days stay hidden, no Missed news", () => {
  const o = run(); assert.deepStrictEqual(o.e.ended, { her: ["D0 today", "D1"], at4: true }, "(the setup: her closed days hidden after Ends) " + JSON.stringify(o.e));
  assert.deepStrictEqual({ moved: o.e.moved, hisMisses: o.e.hisMisses, her: o.e.her }, { moved: true, hisMisses: [], her: ["D0 today", "D1"] }, JSON.stringify(o.e));
});
