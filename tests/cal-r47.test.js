// Check round 47 (v355's calendar: skipped and missed workouts keep their chip; his Late cancel "Same as skipped"). The page plays in its own
// process (cal-r47-probe.mjs). Two catches: the workout page's "Also on" pill shares the calendar's busy-day list (showDay), which v355 made
// list the skipped ones too: the pill said "Also on Dec 7: B" and opened three rows, and in his Client view named his Late cancel "Late cancel";
// and the grey chip of his Late cancel of a missed workout filed after a week opened a red preview ("Late cancel" in crimson).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "cal-r47-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("round 47: the workout page's \"Also on\" pill lists what it counts (the planned and finished), in his Coach and Client views alike: never a skipped one, never \"Late cancel\" in the client's look; the calendar's busy day still lists every chip, his Late cancel by name in his look", () => {
  for (const v of ["coach", "clientView"]) assert.deepStrictEqual(r.pill[v], { pill: "Also: B", rows: ["a:planned", "b:planned"] }, v);
  assert.deepStrictEqual(r.calendarDay, { label: "A; B; S, skipped", rows: ["a:planned", "b:planned", "s:Late cancel"] });
});

test("round 47: his Late cancel's grey chip opens a grey preview (his pick \"Same as skipped\"), filed after a week or not; the client's look as her chip: Missed red once filed, else Skipped grey; a plain filed missed one red for both", () => {
  const p = r.preview, grey = { chip: "skip", day: "st-skip", word: "skipped:Late cancel", cards: "st-skip" };
  assert.deepStrictEqual([p.coachFiled, p.coachFresh], [grey, grey]);
  assert.deepStrictEqual(p.clientFiled, { chip: "miss", day: "st-miss", word: "missed:Missed", cards: "st-miss" });
  assert.deepStrictEqual(p.clientFresh, { chip: "skip", day: "st-skip", word: "skipped:Skipped", cards: "st-skip" });
  for (const k of ["coachMissed", "clientMissed"]) assert.deepStrictEqual(p[k], { chip: "miss", day: "st-miss", word: "missed:Missed", cards: "st-miss" }, k);
});

test("round 47 F3 (his pick, 5 Dec 2026: \"If the day is today then plus new if I click on the workout it shows preview\"): a tap on a day whose only workout is skipped or filed missed makes a new one there, as an empty day; its chip opens its preview; a day with one still its own opens that one; \"+N\" lists them all", () => {
  const d = r.dayTap;
  assert.deepStrictEqual(d.todaySkipped, { day: "S, skipped", made: 1, madeOn: true, preview: null, listed: [] }, "today, her skip alone (the day drawn with it): plus new");
  assert.deepStrictEqual(d.filedMissed, { day: "F, missed", made: 1, madeOn: true, preview: null, listed: [] }, "a filed missed one alone: plus new");
  assert.deepStrictEqual(d.todaySkippedHerApp, { day: "S, skipped", made: 0, madeOn: null, preview: "S", listed: [] }, "her app: she adds none; the day opens the skipped one");
  assert.deepStrictEqual(d.plannedAndSkipped, { day: "A; S2, skipped", made: 0, madeOn: null, preview: "A", listed: [] }, "a planned one and a skipped one: the planned one's preview, as before v355");
  assert.deepStrictEqual(d.plusN, { day: "P; X, skipped; Y, skipped; Z, skipped", made: 0, madeOn: null, preview: null, listed: ["p", "x", "y", "z"] }, "its \"+2\": the day's whole list");
});
