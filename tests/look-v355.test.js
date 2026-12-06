// v355 (the owner's asks and picks of 5 Dec 2026, each after pictures): Late cancel ("if a client is in a package I want an option to skip that workout
// and it still count as if they did that"), a purple row right above Delete workout; and the calendar ("do missed workouts and skipped ones stay on
// calendar ? Because I want them too"): planned in the app's purple (his pick C), skipped grey (a Late cancel too: "Same as skipped"), missed red ("Stay
// red"), finished green, a mark before each name ("I do like checkmark for finished"; his pick 2: no state told by colour alone, nothing crossed out).
// late-cancel, cal-skipped, cal-chips and cal-drag pin those CSS rules and the spoken words as text. Here headless Chrome lays out the real page
// (look-v355-probe.mjs, a made-up client on a 10-session package) on a 402-point phone, light and dark, with Chrome's accessibility tree and CDP's touch.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...a) => JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v355-probe.mjs"), ...a], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const LOOKS = { light: run(), dark: run("dark") };
const scene = (look, k) => { const P = LOOKS[look]; assert.ok(!P.error, look + ": " + P.error); const s = P[k]; assert.ok(s && !s.error, look + " " + k + ": " + (s && s.error)); return s; };
const rgb = (c) => { let m = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(c || ""); if (m) return [m[1], m[2], m[3]].map((v) => Number(v) * 255); m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(c || ""); return m ? [m[1], m[2], m[3]].map(Number) : null; };
const hue = (c) => { const [r, g, b] = rgb(c), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return null; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return h < 0 ? h + 360 : h; };
const chroma = (c) => { const v = rgb(c); return (Math.max(...v) - Math.min(...v)) / 255; };
const chip = (list, tid) => list.find((x) => x.tid === tid);

test("v355: his workout's … has Late cancel for a client on a session package, in the app's purple, right above the red Delete workout (light and dark)", () => {
  for (const look of ["light", "dark"]) {
    const m = scene(look, "menu"); assert.ok(!m.noMenu, look + ": the workout's …");
    const k = m.rows.findIndex((r) => r.text === "Late cancel"); assert.ok(k >= 0, look + ": a Late cancel row: " + m.rows.map((r) => r.text).join(", "));
    const late = m.rows[k], del = m.rows[k + 1];
    assert.strictEqual(late.color, m.purple, look + ": Late cancel in purple");
    assert.ok(del && del.text === "Delete workout" && del.color === m.red, look + ": right above the red Delete workout");
    assert.ok(Math.abs(late.box.b - del.box.y) < 0.5, look + ": nothing between them");
  }
});

test("v355: the calendar's chips: still to do in the app's purple (its 25% over the page, as Apple Calendar), skipped and a Late cancel grey, missed red, finished green; a planned chip lifted by a finger is purple (light and dark)", () => {
  for (const look of ["light", "dark"]) {
    const c = scene(look, "cal"), m = c.month;
    for (const tid of ["t1", "tSkip", "tLate", "tMiss", "tDone"]) assert.ok(chip(m, tid), look + ": the month shows " + tid);
    const plan = chip(m, "t1"), skip = chip(m, "tSkip"), late = chip(m, "tLate"), miss = chip(m, "tMiss"), done = chip(m, "tDone");
    assert.strictEqual(plan.bg, c.want.purple25, look + ": still to do: the app's purple at 25% over the page");
    assert.ok(hue(plan.bg) > 230 && hue(plan.bg) < 290 && hue(plan.ink) > 230 && hue(plan.ink) < 290, look + ": purple, its words too (" + plan.bg + ", " + plan.ink + ")");
    assert.ok(chroma(skip.bg) < 0.03 && chroma(skip.ink) < 0.05, look + ": skipped grey (" + skip.bg + ", " + skip.ink + ")");
    assert.deepStrictEqual([late.bg, late.ink], [skip.bg, skip.ink], look + ": a Late cancel as skipped");
    const red = (h) => h != null && (h > 335 || h < 15), green = (h) => h != null && h > 90 && h < 160;
    assert.ok(red(hue(miss.bg)) && red(hue(miss.ink)), look + ": missed red (" + miss.bg + ", " + miss.ink + ")");
    assert.ok(green(hue(done.bg)) && green(hue(done.ink)), look + ": finished green (" + done.bg + ", " + done.ink + ")");
    const l = scene(look, "lift"); assert.ok(!l.noChip && l.lifted && l.tid === "t1", look + ": the planned chip lifted: " + JSON.stringify(l));
    assert.strictEqual(l.bg, l.brand, look + ": lifted in the app's purple");
  }
});

test("v355: a mark before each name, so no state is told by colour alone: ✓ finished, ✕ missed, the Skip symbol for skipped and a Late cancel, none for one still to do; nothing crossed out", () => {
  for (const look of ["light", "dark"]) {
    const m = scene(look, "cal").month;
    assert.strictEqual(chip(m, "tDone").mark, "\"✓ \"", look + ": finished ✓");
    assert.strictEqual(chip(m, "tMiss").mark, "\"✕ \"", look + ": missed ✕");
    for (const tid of ["tSkip", "tLate"]) { const x = chip(m, tid); assert.deepStrictEqual([x.masked, x.markW], [true, "7px"], look + ": " + tid + ": the Skip symbol, 7 wide in the chip's ink"); }
    assert.strictEqual(chip(m, "t1").mark, "none", look + ": still to do: no mark");
    assert.deepStrictEqual(m.filter((x) => x.crossed).map((x) => x.tid), [], look + ": nothing crossed out");
  }
});

test("v355: no calendar leaves a skipped or missed workout out (the week strip, the month, the day picker's months), and VoiceOver hears \"finished\", \"skipped\" and \"missed\" after each name", () => {
  const c = scene("light", "cal");
  for (const tid of ["tDone", "tSkip"]) assert.ok(chip(c.week, tid), "today's " + tid + " in the week strip");
  assert.deepStrictEqual(["tMiss", "tDone", "tSkip", "t1", "tLate"].filter((tid) => !chip(c.month, tid)), [], "the month shows all five");
  const p = scene("light", "picker"); assert.ok(!p.noReschedule && p.sheet, "Reschedule opens the day picker");
  assert.deepStrictEqual(["tMiss", "tDone", "tSkip", "t1", "tLate"].filter((tid) => !p.chips.includes(tid)), [], "the day picker's months show all five");
  assert.ok(/: Finished, finished; Skipped, skipped$/.test(c.said.tDone), "today: " + c.said.tDone);
  assert.ok(/: Missed, missed$/.test(c.said.tMiss), "yesterday: " + c.said.tMiss);
  assert.ok(/: Late, skipped$/.test(c.said.tLate), "a Late cancel: skipped: " + c.said.tLate);
  assert.ok(/: Planned$/.test(c.said.t1), "still to do: its name alone: " + c.said.t1);
});
