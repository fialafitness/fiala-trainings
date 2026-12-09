// v365's check round 2 (checks-v316/v365/findings-r2/R2.txt), on the real page in headless Chrome with the page's clock and zone set (v365-r2-probe.mjs): R2-1,
// on his device east of Los Angeles past its midnight, Starts > Select Date > the day the picker marks today starts on Los Angeles's day (as the menu's Today,
// R1-1), never past it; R2-2, such a start reads Today on Plan & Access's Starts row (it read Yesterday under a ticked Today); R2-3, in Hawaii after Los
// Angeles's midnight, Starts > Today asks "Start over on Wed, Dec 9?" (his tomorrow), as before round 1; R2-5, a package picked in the Plan pop-up for a client
// whose Time package starts Friday keeps her Friday (a Time package; a Sessions package starts today). Each fails on the build before the fixes. Made-up people.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), memo = {};
const probe = (zone, at, set) => memo[set] || (memo[set] = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r2-probe.mjs"), zone, at, set], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));
const east = () => probe("Asia/Tokyo", "2026-12-09T03:00:00Z", "east"), west = () => probe("Pacific/Honolulu", "2026-12-09T08:30:00Z", "west"), la = () => probe("America/Los_Angeles", "2026-12-08T18:00:00Z", "la");

test("R2-1, R2-2: in Tokyo (Wed there, Tue in Los Angeles) Starts > Select Date > the day marked today starts on Los Angeles's day, asked as today on a running plan; the Starts row then says Today, after the Plan pop-up's switch too", () => {
  const o = east(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.days, { today: "2026-12-09", la: "2026-12-08" });
  assert.deepStrictEqual([o.pickRunning.marked, o.pickRunning.ask && o.pickRunning.ask.title, /Until then/.test((o.pickRunning.ask || {}).text || ""), o.pickRunning.startedOn, o.pickRunning.pa], ["2026-12-09", "Start over today?", false, "2026-12-08", { starts: "Today", foot: "" }]);
  assert.deepStrictEqual([o.pickEnded.ask, o.pickEnded.startedOn, o.pickEnded.pa], [null, "2026-12-08", { starts: "Today", foot: "" }], "an ended plan: nothing asked");
  assert.deepStrictEqual([o.sw.startedOn, o.sw.pa], ["2026-12-08", { starts: "Today", foot: "" }], "the Plan pop-up's switch");
});

test("R2-3: in Hawaii (Tue 10:30 pm there, Wed in Los Angeles) Starts > Today starts on Los Angeles's Wednesday and asks it as that day, his tomorrow", () => {
  const o = west(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.days, { today: "2026-12-08", la: "2026-12-09" });
  assert.ok(/^Start over on .*Dec 9\?$/.test(o.today.ask && o.today.ask.title) && /starts again on that day/.test(o.today.ask.text), JSON.stringify(o.today.ask));
  assert.strictEqual(o.today.startedOn, "2026-12-09");
});

test("R2-5: a package picked in the Plan pop-up for a client whose Time package starts Friday keeps her Friday (her app stays closed until then); a Sessions package starts today", () => {
  const o = la(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.toTime, { r: "ok", startedOn: "2026-12-11", pa: { starts: "Fri, Dec 11", foot: "Jane sees no workouts until Fri, Dec 11, when their package starts." } });
  assert.deepStrictEqual(o.toSessions, { r: "ok", startedOn: "2026-12-08", pa: { starts: null, foot: "" } });
});
