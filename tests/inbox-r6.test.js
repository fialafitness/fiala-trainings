// v358's check round 6 (6 Dec 2026): the coach's Notifications, measured on the real page in headless Chrome (chrome-page.js), the probe in a process of
// its own. R6-1 and R6-2: the bar the swipe back brings in for a workout opened from a notification kept the round home circle where the workout's own
// bar has it aside (index.html, by width: beside the switch at 370 and less, at 381 and less beside Messages, and at 384-519 beside a warning, the
// warning blanked by a settings page over it), so the swipe carried the circle through the slide and it blinked out as the page landed.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "inbox-r6-swipe-probe.mjs"), ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("R6-1, R6-2: the swipe back's bar has the home circle exactly where the workout's has it: aside at 375 with Messages, at 360, and at 402 beside a full phone's warning carried from Health & safety; kept at 375 with no Messages, at 402 calm, at 600", () => {
  const cases = [["375", "phone", "calm", true], ["360", "none", "calm", true], ["375", "none", "calm", false], ["402", "phone", "calm", false], ["402", "none", "full", true], ["600", "none", "full", false]];
  for (const [w, ph, mode, aside] of cases) {
    const r = run(w, ph, mode);
    assert.strictEqual(r.error, undefined, r.error);
    assert.strictEqual(r.opened, true, w + " " + ph + " " + mode + ": Health & safety opened over the workout");
    assert.deepStrictEqual([r.onWorkout.home, r.copy.homeHidden], [!aside, aside], w + " " + ph + " " + mode + ": the workout's own bar and the swipe's copy agree");
  }
  const f = run("402", "none", "full");
  assert.strictEqual(f.copy.words, "Not saved on this device · free up space", "the copy carries the warning the landing writes again (R6-1: Health & safety had blanked it)");
});
