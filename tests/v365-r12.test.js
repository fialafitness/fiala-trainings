// v365's check round 12 (checks-v316/v365/findings-r12/R12.txt), R12-1: an older device's start (his iPhone still on v364 after the push: it writes her
// start, never her closed days), then the very same later day set again on the Mac, left two stretches of her closed days ending that day; noteWait moved
// only the first when her start changed again, and round 11's mark went on the one left running, so days her app was open were hidden from her for good,
// with no Missed news. noteWait now moves every stretch that ends on her start before the change. Fails on the build before the fix (a mark kept off the
// running one alone leaves its old end, which a start moved back before her closed days uncovers: the "back" test). Run in Los Angeles's zone in its own
// process (the probe sets its own clock). Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo; const run = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r12-probe.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, TZ: "America/Los_Angeles" } }).trim().split("\n").pop()));
const TUE = ["2026-12-08"], OPEN_MISSED = ["2026-12-07", "2026-12-09", "2026-12-10"];

test("R12-1: Starts Fri on the Mac, Today on his v364 iPhone, Fri again on the Mac, then Today on the Mac: only Tuesday (her closed day) stays hidden; Wed and Thu are hers, Missed once past", () => {
  const o = run().today; assert.deepStrictEqual(o, { startedOn: "2026-12-09", wed: TUE, fri: TUE, friMissed: OPEN_MISSED, mon: TUE }, JSON.stringify(o));
});

test("R12-1: the same, then Starts > Thu Dec 10 on the Mac: Tuesday and Wednesday (closed) stay hidden, her first day is hers", () => {
  const o = run().thu; assert.deepStrictEqual(o, { startedOn: "2026-12-10", wed: ["2026-12-08", "2026-12-09"], fri: ["2026-12-08", "2026-12-09"], friMissed: ["2026-12-07", "2026-12-10"], mon: ["2026-12-08", "2026-12-09"] }, JSON.stringify(o));
});

test("R12-1: the same, then on Thursday Starts > Sat Dec 5 (before her closed days): Wed and Thu, open days, never come back hidden", () => {
  const o = run().back; assert.deepStrictEqual(o, { startedOn: "2026-12-05", wed: TUE, thu: TUE, fri: TUE, friMissed: OPEN_MISSED, mon: TUE }, JSON.stringify(o));
});

test("R12-1: his v364 iPhone's start a later day (Mon Dec 14), then Fri again on the Mac and Today on Wednesday: only Tuesday stays hidden", () => {
  const o = run().later; assert.deepStrictEqual(o, { startedOn: "2026-12-09", wed: TUE, fri: TUE, friMissed: OPEN_MISSED, mon: TUE }, JSON.stringify(o));
});

test("R12-1: with no v364 step (v365 devices alone), the same taps hide Tuesday alone, as before the fix", () => {
  const o = run().v365; assert.deepStrictEqual({ wed: o.wed, fri: o.fri, mon: o.mon }, { wed: TUE, fri: TUE, mon: TUE }, JSON.stringify(o));
});
