// v364's check round 4 (checks-v316/v364/findings-r4/R4.txt): his edit of a package from Pause to Renew or back keeps the last day he set with Ends,
// wherever it falls; each finding with a test that fails on the build before its fix. Made-up people only.
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday, daysLater } from "../app/util.js";
import { planDates, endPlan } from "../app/model.js";
const { fns } = await load();
const A = [fns.today(), laToday()].sort()[1];
const dow = (iso) => new Date(iso + "T12:00:00").getDay();
const back = (iso, wd) => daysLater(iso, -((dow(iso) - wd + 7) % 7));   // the weekday wd (0 Sunday) on or before iso
const PK = (whenDone, extra = {}) => ({ id: "pp", name: "4-Week Program", kind: "monthly", size: 8, whenDone, ...extra });
const plan = (startedOn, until, extra = {}) => ({ id: "pp", name: "4-Week Program", kind: "monthly", size: 8, whenDone: "pause", startedOn, until, ...extra });

test("R4-3: a Sunday exactly one length after the first day of the stretch it ends, set with Ends while she was in an earlier stretch (time bought ahead): kept when the package renews", () => {
  const s0 = back(daysLater(A, -28), 0), p = endPlan(plan(s0, daysLater(s0, 27)), daysLater(s0, 14), daysLater(s0, 56));
  const r = fns.replan(p, PK("renew"), []);
  assert.deepStrictEqual(planDates(r, A).end, daysLater(s0, 56), "her stretch ends on that Sunday, the next renews on the Monday");
});

test("R4-4: a monthly package begun on the 31st, switched from Renew to Pause and back: her months keep their days (no day reads as set by hand, none lost)", () => {
  let s = A.slice(0, 7) + "-31"; for (let i = 0; i < 24 && !(s <= daysLater(A, -40) && new Date(s + "T12:00:00").getDate() === 31); i++) { const d = new Date(s.slice(0, 7) + "-01T12:00:00"); d.setMonth(d.getMonth() - 1); s = fns.localIso(d).slice(0, 7) + "-31"; }
  const p = { id: "pm", name: "Monthly", kind: "monthly", size: null, whenDone: "renew", length: 1, unit: "months", startedOn: s };
  const toPause = fns.replan(p, { id: "pm", name: "Monthly", kind: "monthly", size: null, whenDone: "pause", length: 1, unit: "months" }, []);
  assert.strictEqual(fns.planDatesWords(toPause, planDates(toPause, A)), "", "Pause: her month as it was, no grey line");
  const again = fns.replan(toPause, p, []);
  assert.deepStrictEqual(planDates(again, A), planDates(p, A), "back to Renew: the same month, renewing on the same day");
});

test("R4-5: Sunday after 4 weeks set on her stretch, begun on a Sunday, after an earlier Ends ran into it: kept when the package renews", () => {
  const s0 = back(daysLater(A, -56), 0);
  let p = endPlan(plan(s0, daysLater(s0, 27)), daysLater(s0, 21), daysLater(s0, 70));
  const d = planDates(p, A); assert.strictEqual(d.start, daysLater(s0, 56));
  p = endPlan(p, A, daysLater(s0, 84));
  const r = fns.replan(p, PK("renew"), []);
  assert.deepStrictEqual(planDates(r, A).end, daysLater(s0, 84), "the Sunday he set, not the Saturday before");
});

test("R4-6: Sunday after 1 week on a 1-week package begun midweek (Pause lays it in two stretches): Renew lays the same stretches, and back to Pause her last day is that Sunday", () => {
  const s0 = back(A, 2), w = plan(s0, daysLater(s0, 6), { name: "Weekly", size: 2, length: 1, unit: "weeks" }), sun = daysLater(s0, 12);
  const p = endPlan(w, A, sun);
  const pk = { id: "pp", name: "Weekly", kind: "monthly", size: 2, length: 1, unit: "weeks" };
  const r = fns.replan(p, { ...pk, whenDone: "renew" }, []);
  assert.deepStrictEqual([planDates(r, daysLater(s0, 8)).start, planDates(r, daysLater(s0, 8)).end], [daysLater(s0, 7), sun], "her second stretch ends on the Sunday");
  assert.strictEqual(fns.replan(r, { ...pk, whenDone: "pause" }, []).until, sun, "back to Pause: her last day the Sunday, never the Monday before");
});
