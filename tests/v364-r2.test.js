// v364's check round 2 (checks-v316/v364/findings-r2/R2.txt): each finding with a test that fails on the build before its fix. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { planDates, endPlan } from "../app/model.js";
import { daysLater, laToday } from "../app/util.js";
import { load } from "./load.js";
const { fns } = await load();
const here = path.dirname(fileURLToPath(import.meta.url));

test("R2-3: after his Length changed, a stretch whose Ends he had set keeps its own first day: After 1 month counts from it and leaves Starts where it was", () => {
  const p = { ...endPlan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, whenDone: "renew", startedOn: "2026-11-03" }, "2026-12-08", "2027-01-03"), length: 1, unit: "months" };
  assert.deepStrictEqual(planDates(p, "2026-12-08"), { start: "2026-12-01", end: "2027-01-03", natural: "2026-12-31", renew: true }, "After 1 month: one month from her stretch's first day (it read Dec 2)");
  assert.deepStrictEqual(planDates(endPlan(p, "2026-12-08", "2026-12-31"), "2026-12-08"), { start: "2026-12-01", end: "2026-12-31", natural: "2026-12-31", renew: true }, "tapped: Starts stays Dec 1 (it jumped to Dec 3)");
});

test("R2-1, R2-2, R2-4 on the real page (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r2-probe.mjs")], { encoding: "utf8", timeout: 180000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual(out.r1, { inside: true, scrolls: true }, "R2-1: ten packages on a phone on its side: the Plan menu fits the screen and scrolls");
  assert.deepStrictEqual([out.r2.month.start, out.r2.month.line, out.r2.month.saved], [out.r2.today, true, true], "R2-2: Ends a month's worth on a package that had ended: the days coloured from today, as Done saves it, its line the same as the page then");
  assert.deepStrictEqual([out.r2.grace.start, out.r2.grace.same], [out.r2.grace.laid, true], "R2-2: a few days' grace: the days coloured from the stretch Done lays");
  assert.deepStrictEqual(out.r4, { closed: true, kept: "pc" }, "R2-4: a package deleted on his other device: the open Plan menu goes, and a pick of it changes nothing");
});

test("R3-2 (round 3): Sunday after 4 weeks on a Pause package that began on a Sunday (exactly one length on) stays when the package is switched to Renew, and through Pause and back", () => {
  const A = [fns.today(), laToday()].sort()[1], sun = daysLater(A, -((new Date(A + "T12:00:00").getDay()) % 7));   /* (the Sunday on or before today: she is in her first 4 weeks; round 5's note: dates from today) */
  const pause = { id: "pp", name: "4-Week Program", kind: "monthly", size: null, whenDone: "pause", startedOn: sun, until: daysLater(sun, 27) };
  const set = endPlan(pause, A, daysLater(sun, 28));
  assert.deepStrictEqual([set.until, set.spans], [daysLater(sun, 28), [{ start: sun, end: daysLater(sun, 28) }]], "the Sunday he picked, kept as a span too");
  const pk = { id: "pp", name: "4-Week Program", kind: "monthly", size: null, whenDone: "renew" };
  const renew = fns.replan(set, pk, []), d = planDates(renew, A);
  assert.deepStrictEqual([d.start, d.end], [sun, daysLater(sun, 28)], "Renew: her stretch still ends on that Sunday, the next renews on the Monday");
  const back = fns.replan(fns.replan(renew, { ...pk, whenDone: "pause" }, []), pk, []);
  assert.deepStrictEqual(planDates(back, A).end, daysLater(sun, 28), "Renew -> Pause -> Renew: the same");
});

test("R3-2 (round 3), time bought ahead: a Pause package given Ends two lengths on, then switched to Renew, renews a length at a time (no one long stretch)", () => {
  const A = [fns.today(), laToday()].sort()[1], s0 = daysLater(A, -1);
  const base = { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, whenDone: "pause", startedOn: s0, until: daysLater(s0, 27) };
  const ahead = endPlan(base, A, daysLater(s0, 55));
  const renew = fns.replan(ahead, { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, whenDone: "renew" }, []);
  assert.deepStrictEqual([renew.spans, planDates(renew, A).end], [undefined, daysLater(s0, 27)], "her stretch its own 4 weeks, the next renewing the day after");
});
