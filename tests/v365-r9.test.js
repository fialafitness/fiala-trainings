// v365's check round 9 (checks-v316/v365/findings-r9/R9.txt): R9-1, when her start is the day the Starts picker marks today and Los Angeles's day is another
// (Hawaii after LA's midnight, Tokyo before it), the picker opens coloured from her own start, its line ending where Plan & Access's Ends does, as Done
// keeps it (it was coloured a day off); R9-2, on his device east of Los Angeles before its midnight, on the first day of her next stretch by his clock,
// the package builder's Renew -> Pause keeps the stretch his screen shows (her package ended tonight in Los Angeles, his card "Ended Dec 8"), as v364
// did, and still moves no start past LA's day (R8-1 (b)). Each fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const probe = (zone, at, set, start) => JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r9-probe.mjs"), zone, at, set, start], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop());
const TOKYO = ["Asia/Tokyo", "2026-12-09T03:00:00Z"], HAWAII = ["Pacific/Honolulu", "2026-12-09T08:30:00Z"];

test("R9-1: her start on the day the picker marks today, Los Angeles's day another: Starts > Select Date opens coloured from her start, ending as Ends says, and Done keeps it", () => {
  const h = probe(...HAWAII, "pick", "2026-12-08"), t = probe(...TOKYO, "pick", "2026-12-09"); assert.ok(!h.error && !t.error, h.error || t.error);
  assert.deepStrictEqual([h.days, t.days], [{ today: "2026-12-08", la: "2026-12-09" }, { today: "2026-12-09", la: "2026-12-08" }]);
  assert.deepStrictEqual(h.pick, { rows: { starts: "Today", ends: "Mon, Jan 4, 2027" }, opened: { marked: "2026-12-08", from: "2026-12-08", to: "2027-01-04", line: "4 weeks · Ends Mon, Jan 4, 2027" }, ask: null, startedOn: "2026-12-08", until: "2027-01-04" });
  assert.deepStrictEqual(t.pick, { rows: { starts: "Today", ends: "Tue, Jan 5, 2027" }, opened: { marked: "2026-12-09", from: "2026-12-09", to: "2027-01-05", line: "4 weeks · Ends Tue, Jan 5, 2027" }, ask: null, startedOn: "2026-12-09", until: "2027-01-05" });
});

test("R9-2: in Tokyo before Los Angeles's midnight, the builder's Renew -> Pause on a renewing client whose next stretch began on his day keeps that stretch: 28 days left, until Jan 5", () => {
  const o = probe(...TOKYO, "renew", "2026-11-11"); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.renew, { before: "28 days left | Renews Jan 6, 2027", after: "28 days left | Until Jan 5, 2027", startedOn: "2026-11-11", until: "2027-01-05" });   // (a Pause plan stores no whenDone: Pause is the default)
});

test("R9-2: there, Renew -> Pause in weeks, a month, days and with sessions inside ends where his screen shows; a stretch set by hand keeps her start", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r9-day.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, TZ: "Asia/Tokyo" } }).trim().split("\n").pop());
  assert.deepStrictEqual(r, { today: "2026-12-09", la: "2026-12-08", weeks: { startedOn: "2026-11-11", until: "2027-01-05" }, month: { startedOn: "2026-11-09", until: "2027-01-08" },
    days: { startedOn: "2026-11-29", until: "2026-12-18" }, sessions: { startedOn: "2026-11-11", until: "2027-01-05" }, byHand: { startedOn: "2026-11-04", until: "2027-01-05" } });
});
