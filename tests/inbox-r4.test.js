// v358's check round 4 (6 Dec 2026): the coach's Notifications, measured on the real page in headless Chrome (chrome-page.js), the probe in a process of
// its own. R4-1: on a 384-499-point phone (his own 402 iPhone), a workout opened from a notification never showed the bar's warnings that have nowhere
// else to show ("Not saved on this device · free up space"; "Couldn't save" with its banner scrolled away): no room was left beside the home circle.
// Round 5 (R5-1): a page over the workout blanked the words and Back left them blank, the circle gone with nothing in its place; (R5-2) the
// swipe back's copy of the bar kept the circle over the warning fading in.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (name, ...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "inbox-r4-" + name + "-probe.mjs"), ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("R4-1: on his 402 iPhone (and a 440), a warning with nowhere else to show is drawn beside Back, the home circle stepping aside; with none, the home circle stays", () => {
  for (const w of ["402", "440"]) {
    const r = run("warn", w);
    assert.strictEqual(r.error, undefined, r.error);
    assert.deepStrictEqual([r.calm.home, r.calm.drawn], [true, false], w + ": no warning, the home circle up");
    assert.deepStrictEqual([r.full.err, r.full.home, r.full.drawn, r.full.whole], [true, false, true, true], w + ": the device full, its words drawn whole, the home circle aside");
    assert.ok(r.full.clear >= 8, w + ": clear of the switch (" + r.full.clear + ")");
    assert.deepStrictEqual([r.sub.opened, r.sub.back.text !== "", r.sub.back.home, r.sub.back.drawn], [true, true, false, true], w + ": Health & safety over the workout, then Back: the warning is back, the home circle aside (round 5, R5-1: Back left the words blank and the circle gone, nothing in its place)");
    assert.deepStrictEqual([r.blank.err, r.blank.home], [true, true], w + ": the words blanked with the warning's mark left on: the home circle stays (round 5, R5-1)");
    assert.deepStrictEqual([r.copyFull, r.copyCalm], [true, false], w + ": the bar a swipe back brings in has the home circle aside beside a warning, so it fades out as the words fade in (round 5, R5-2: it stood over them, then blinked out); with no warning it stays");
  }
  const m = run("warn", "600");
  assert.strictEqual(m.error, undefined, m.error);
  assert.deepStrictEqual([m.full.home, m.full.drawn, m.copyFull], [true, true, false], "600 (a Mac window): room for both, the home circle kept beside the warning, in the swipe's copy too");
});
