// v306 (the audit of 15 Nov 2026, #1): the device copy in the browser's database is written once for a burst of changes, 120 ms after it, and at
// once when the app is left (hidden, or closed). devicecopy.test.js checks the database holds the copy; nothing checked the leaving, so a
// change made just before the app went to the background could stay unwritten (an iPhone may end a hidden app at any time). Here the real
// sync.js runs on a stand-in database that counts its writes (devicecopy-leave-probe.mjs, its own process, real timers).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "devicecopy-leave-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("v306: five saves in a burst make one write to the device's database, 120 ms after it, never one each", () => {
  assert.deepStrictEqual(P.burst, { before120: 0, after: 1, inDb: true });
});

test("v306: a change made just before the app is left is written at once: the app hidden (the home screen, another app) or closed (pagehide), never 120 ms later", () => {
  for (const how of ["hidden", "pagehide"]) assert.deepStrictEqual(P[how], { soon: { writes: 1, inDb: true }, after: 1 }, how);
});
