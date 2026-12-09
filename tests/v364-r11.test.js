// v364's check round 11 (checks-v316/v364/findings-r11/R11.txt): each finding with a test that fails on the build before its fix. Made-up people only.
// - R11-1: a package counted in months begun on a 29th-31st worded its stretches that begin on a shorter month's last day from that day on the
//   calendar, not in her own months: her own last day read "1 month and 1 day", Sunday after 1 month a day more than it adds (the grey line, the
//   Ends days' line): lengthWords counts from where her own length ends;
// - R11-2: Starts' days kept the package's length as it was when they came up, after his other device changed it (Done saved the new one);
// - R11-3: at a root font of 28 or more (a computer browser's font set past 26; never on an iPhone, where fitText caps the root at 24: round 12's
//   note) the 240-point cap cut the year off Starts and Ends ("Wed, Jan 13, 2…").
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import * as M from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const { fns } = await load();

test("R11-1: a monthly package begun Oct 31, in her Nov 30 stretch (her own month ends Dec 30): Ends Sunday after 1 month (Jan 3) reads \"1 month and 4 days.\", Dec 31 \"1 month and 1 day.\"; weeks unchanged (Nov 30 to Jan 2: 4 weeks and 6 days)", () => {
  const p = { id: "m", name: "Monthly", kind: "monthly", size: 8, whenDone: "renew", length: 1, unit: "months", startedOn: "2026-10-31" };
  const at = "2026-12-08", sun = M.endPlan(p, at, "2027-01-03"), d = M.planDates(sun, at);
  assert.deepStrictEqual([d.start, d.end, d.natural], ["2026-11-30", "2027-01-03", "2026-12-30"]);
  assert.ok(/^1 month and 4 days\. Then it renews every month, starting /.test(fns.planDatesWords(sun, d)), fns.planDatesWords(sun, d));
  const one = M.endPlan(p, at, "2026-12-31");
  assert.ok(/^1 month and 1 day\. /.test(fns.planDatesWords(one, M.planDates(one, at))), fns.planDatesWords(one, M.planDates(one, at)));
  assert.strictEqual(typeof M.lengthWords === "function" ? M.lengthWords(p, "2026-11-30", "2026-12-30", "2026-12-30") : "none", "1 month", "her own month, as After 1 month gives it");
  const w = { id: "w", name: "4-Week Program", kind: "monthly", size: 8, whenDone: "renew", startedOn: "2026-11-30" }, wd = M.endPlan(w, at, "2027-01-02");
  assert.ok(/^4 weeks and 6 days\. /.test(fns.planDatesWords(wd, M.planDates(wd, at))), "weeks: " + fns.planDatesWords(wd, M.planDates(wd, at)));
});

test("R11-2, R11-3 on the real page (headless Chrome): Starts' days read the package's new Length merged while they were up; Ends' day of next year whole at a root font of 28 (a computer browser's font set past 26: on an iPhone fitText caps the root at 24, where every day already fit)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r11-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.strictEqual(out.starts, "6 weeks", "R11-2: the line says what Done saves");
  assert.deepStrictEqual(out.year.whole, true, "R11-3: " + out.year.text + " whole");
});
