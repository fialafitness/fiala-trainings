// v422 (the owner's ask of 31 Dec 2026, after asking what happens when a client with a 4-week package moves a workout past its end: "it shouldnt let people move
// beyond their time"; the picture Reschedule-limit.png, "Build it"): in the client's app Reschedule stops at a Time package's last day, the days after it grey, a line
// under them saying why. The coach moves a workout to any day, and a package that renews has no last day. The drag on the calendar: cal-drag.test.js. Made-up people.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "package-limit-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const shut = (x) => x === true || x === "no month", open = (x) => x === false || x === "no month";   // (the next month is not there at all when the package ends on a month's last day)

test("the client's Reschedule, from the row, the workout's date and its three dots: the package's last day can be picked, none after it, and the line under the days says so, with no button", () => {
  assert.ok(!r.error, r.error);
  for (const k of ["row", "date", "more"]) {
    assert.deepStrictEqual([r[k].up, r[k].last, r[k].line, r[k].done, r[k].by], [true, true, r.words, false, "dpLine"], k);
    assert.ok(shut(r[k].after), k + ": the day after");
  }
  assert.strictEqual(r.moved, true, "a tap on the last day moves it there");
  assert.deepStrictEqual(r.refused, [false, true], "asked again at the pick: never past it");
});

test("the coach changing the package while the client's days are open changes them at the next redraw", () => {
  assert.ok(open(r.longer[0])); assert.strictEqual(r.longer[1], true);
  assert.strictEqual(r.renewsNow[0], false, "no line once it renews"); assert.ok(open(r.renewsNow[1]));
});

test("no limit and no line: a package that renews, a Sessions package, no package, and the coach, in Coach view and Client view", () => {
  for (const k of ["renews", "sessions", "none", "coach", "coachClientView"]) { assert.deepStrictEqual([r[k].up, r[k].last, r[k].after, r[k].line, r[k].done], [true, true, false, "", false], k); }
});

test("a workout the coach planned after the last day can still be brought back into the package; the coach's Starts keeps its line and its Done", () => {
  assert.strictEqual(r.beyond.up, true); assert.strictEqual(r.beyond.line, r.words); assert.strictEqual(r.beyond.month, true); assert.ok(shut(r.beyond.after));
  assert.strictEqual(r.back, true);
  assert.deepStrictEqual(r.starts, { done: true, line: true });
});

test("the months follow the package's end while the days are open: on to a later month, back with that month in sight, and on once it renews (check round 1)", () => {
  const f = r.follow;
  assert.deepStrictEqual([f.far.last, f.far.next, f.far.line, f.farCell], [f.farMonth, true, f.farLine, true]);
  assert.deepStrictEqual([f.turned.on, f.turned.next], [f.farMonth, false], "the arrow stops at the new last month");
  assert.deepStrictEqual([f.back.last, f.back.on, f.back.next, f.back.line, f.back.by], [f.nearMonth, f.nearMonth, false, f.backLine, "dpLine"]);
  assert.deepStrictEqual([f.renew.next, f.renew.line, f.renew.by], [true, "", null]); assert.ok(f.renew.last > f.farMonth);
  assert.deepStrictEqual(r.gone, [1, true], "a last day in a month gone by: this month, nothing to pick");
});
