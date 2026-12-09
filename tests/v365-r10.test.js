// v365's check round 10 (checks-v316/v365/findings-r10/R10.txt), R10-1: a start he moves back to a day inside her closed days (her app was closed then, her
// package not started) keeps those days' workouts hidden from her for good and out of his Missed news, as pick B says, as a start moved to before her
// closed days already did (inWait's cut for a start no noteWait saw, R3-1, had brought them back as Missed). Fails on the build before the fix. Run in Los
// Angeles's zone in its own process, so every zone run reads it alike. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo; const run = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r10-probe.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, TZ: "America/Los_Angeles" } }).trim().split("\n").pop()));

test("R10-1: her start moved back into her closed days (not started yet): the days her app was closed stay hidden from her and are no Missed news for him; today's is hers", () => {
  const o = run(); assert.strictEqual(o.today, o.la);
  assert.deepStrictEqual(o.b1, { startedOn: true, hisMisses: [], her: ["D+1 first", "D0 today"] });
});

test("R10-1: Start over on a day inside the closed days before her package began: nothing hidden comes back, to her or as his news", () => {
  const o = run(); assert.deepStrictEqual({ startedOn: o.b2.startedOn, sameNews: o.b2.sameNews, sameList: o.b2.sameList }, { startedOn: true, sameNews: true, sameList: true }, JSON.stringify(o.b2));
});

test("R10-1: a start moved to before her closed days keeps them hidden as before; the day before them, never closed, stays Missed", () => {
  const o = run(); assert.deepStrictEqual(o.b3, { startedOn: true, hisMisses: ["D-3 before"], her: ["D+1 first", "D-3 before", "D0 today"] });
});
