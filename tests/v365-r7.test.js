// v365's check round 7 (checks-v316/v365/findings-r7/R7.txt), his Mac in Hawaii in the hours after Los Angeles's midnight (v365-r7-probe.mjs, headless Chrome):
// R7-1, a Time package picked on her first day (Los Angeles's) keeps her start (it started on his day, Los Angeles's yesterday: a paid day lost, her
// Tuesday back as Missed); R7-2, the picker's marked today starts on Los Angeles's day in every zone, and a Sessions package's start never ends her closed
// days: her Tuesday, closed in Los Angeles, stays hidden. Each fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r7-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));

test("R7-1: in Hawaii after Los Angeles's midnight, a Time package picked on her first day (Los Angeles's Wednesday) keeps her start; her Tuesday stays hidden", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.days, { today: "2026-12-08", la: "2026-12-09" });
  assert.deepStrictEqual(o.sw6, { r: "ok", startedOn: "2026-12-09", hidden: true });
});

test("R7-2: there, Starts > Select Date > the day the picker marks today starts on Los Angeles's day, and a switch to 10 Sessions leaves her closed days as they were: her Tuesday stays hidden", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.marked, { marked: "2026-12-08", startedOn: "2026-12-09", hidden: true });
  assert.deepStrictEqual([o.sessions.r, o.sessions.hidden], ["ok", true]);
});
