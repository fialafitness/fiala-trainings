// v358's check round 7 (6 Dec 2026): the coach's Notifications, measured on the real page in headless Chrome (chrome-page.js) with real touch events, the
// probe in a process of its own. R7-1: the swipe back from a workout opened on the trip to its conversation read only the hidden attribute of the live
// bar's buttons, so the home circle put aside by CSS (a narrow phone, Messages, a warning) counted as there, and the conversation's popped in as it landed.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "inbox-r7-swipe-probe.mjs"), ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("R7-1: on a 375-point iPhone with Messages, the swipe back to the conversation fades its home circle in (the workout's bar had it aside); on a 402 it stays put", () => {
  const a = run("375", "phone"), b = run("402", "phone");
  for (const r of [a, b]) assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([a.onWorkout.view, a.onWorkout.home, a.held.on, a.held.glassIn.includes("barHome"), a.landed.page, a.landed.home], ["training", false, true, true, "post", true], "375 + Messages: the circle comes in with the title and Messages");
  assert.deepStrictEqual([b.onWorkout.home, b.held.glassIn.includes("barHome"), b.landed.home], [true, false, true], "402: the circle is on both bars, it stays where it is");
});
