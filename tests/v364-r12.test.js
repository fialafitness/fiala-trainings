// v364's check round 12 (checks-v316/v364/findings-r12/R12.txt): R12-1, round 11's lengthWords still worded some stretches of a package counted in
// months begun on the 29th-31st in calendar months: a stretch cut a day short read "1 month" (her full month's words), and two of her 3-month lengths
// read "6 months and 2 days". It now counts on the days her months begin. The test fails on the build before its fix. Made-up people only.
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import * as M from "../app/model.js";
const { fns } = await load();

test("R12-1: a month begun Oct 31 cut a day short (Dec 29) reads \"30 days\", her own month (Dec 30) \"1 month\"; two of her 3-month lengths begun Nov 30 read \"6 months\"; round 11's Sunday after still \"1 month and 4 days\"", () => {
  const p = { id: "m", name: "Monthly", kind: "monthly", size: 8, whenDone: "renew", length: 1, unit: "months", startedOn: "2026-10-31" }, at = "2026-12-08";
  const lw = (...a) => (typeof M.lengthWords === "function" ? M.lengthWords(...a) : "none");
  assert.strictEqual(lw(p, "2026-11-30", "2026-12-29", "2026-12-30"), "30 days", "a day short of her month");
  assert.strictEqual(lw(p, "2026-11-30", "2026-12-30", "2026-12-30"), "1 month", "her own month");
  assert.strictEqual(lw({ id: "q", name: "Quarter", kind: "monthly", size: 24, length: 3, unit: "months", startedOn: "2026-11-30", until: "2027-05-29" }, "2026-11-30", "2027-05-29", "2027-02-27"), "6 months", "two of her lengths");
  const cut = M.endPlan(p, at, "2026-12-29");
  assert.ok(/^30 days\. Then it renews every month, starting /.test(fns.planDatesWords(cut, M.planDates(cut, at))), fns.planDatesWords(cut, M.planDates(cut, at)));
  const sun = M.endPlan(p, at, "2027-01-03");
  assert.ok(/^1 month and 4 days\. /.test(fns.planDatesWords(sun, M.planDates(sun, at))), fns.planDatesWords(sun, M.planDates(sun, at)));
});
