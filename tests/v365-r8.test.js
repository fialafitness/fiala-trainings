// v365's check round 8 (checks-v316/v365/findings-r8/R8.txt): R8-1, on his device east of Los Angeles before its midnight (Tokyo, Wed noon, LA Tue 7 pm),
// Ends > Select Date on a Pause package of two stretches and the package builder's Renew -> Pause edit keep her start, never Los Angeles's tomorrow (her
// app stayed closed until LA's midnight, and Ends hid her Tuesday for good); R8-2, Starts > Select Date > Done with nothing changed asks nothing and
// changes nothing (Hawaii after LA's midnight, Tokyo before it), and the picker colours its days and writes its line from the day Done saves. Each
// fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), memo = {};
const probe = (zone, at, set, start = "") => { const k = [zone, set, start].join("|"); return memo[k] || (memo[k] = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r8-probe.mjs"), zone, at, set, start], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop())); };
const TOKYO = ["Asia/Tokyo", "2026-12-09T03:00:00Z"], HAWAII = ["Pacific/Honolulu", "2026-12-09T08:30:00Z"];

test("R8-1 (a): in Tokyo before Los Angeles's midnight, Ends > Select Date on her Pause package of two stretches keeps her start: her app stays open, her Tuesday hers", () => {
  const o = probe(...TOKYO, "fold"); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.days, { today: "2026-12-09", la: "2026-12-08" });
  assert.deepStrictEqual(o.fold, { startedOn: "2026-11-11", until: "2026-12-15", waits: 0, tueHidden: false });
});

test("R8-1 (b): there, the package builder's Renew -> Pause edit of a renewing package whose first stretch he ended by hand keeps her start", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r8-day.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, TZ: "Asia/Tokyo" } }).trim().split("\n").pop());
  assert.deepStrictEqual(r, { today: "2026-12-09", la: "2026-12-08", startedOn: "2026-11-04", until: "2027-01-05" });   // (round 9, R9-2: her last day as his screen shows it, v364's; the start still LA's)
});

test("R8-2: Starts > Select Date > Done with nothing changed asks nothing and changes nothing, in Hawaii after Los Angeles's midnight and in Tokyo before it", () => {
  const h = probe(...HAWAII, "pick", "2026-12-08"), t = probe(...TOKYO, "pick", "2026-12-09"); assert.ok(!h.error && !t.error, h.error || t.error);
  assert.deepStrictEqual([h.pick, t.pick], [{ ask: null, startedOn: "2026-12-08" }, { ask: null, startedOn: "2026-12-09" }]);
});

test("R8-2: the day the picker marks today, tapped: its colours begin and its line ends where Done then saves (Hawaii and Tokyo)", () => {
  for (const z of [HAWAII, TOKYO]) {
    const o = probe(...z, "marked", "2026-12-12"); assert.ok(!o.error, o.error);
    assert.strictEqual(o.marked.from, o.marked.startedOn, z[0] + ": coloured from " + o.marked.from + ", saved from " + o.marked.startedOn);
    assert.ok(o.marked.line.includes(o.marked.endWords.replace(/, \d{4}$/, "")), z[0] + ": " + o.marked.line + " / " + o.marked.endWords);
  }
});
