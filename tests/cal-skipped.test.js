// v355. His ask, 5 Dec 2026: "Also do missed workouts and skipped ones stay on calendar ? Because I want them too". His picks: missed "Stay red";
// a Late cancel "Same as skipped"; after the picture Skipped-colour-options.jpg, C: planned workouts in the app's purple, skipped ones in the grey
// (which already marks a skip on Progress and in the preview). Before, a skipped workout had no chip, and a missed one lost its red chip once filed
// to History after a week. The drawn chips play in cal-chips-probe.mjs (cal-chips.test.js).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8"), js = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const app = await load();
const { fns } = app;
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n) => day(n) + "T09:00:00.000Z";
const W = (n, extra = {}) => ({ id: "w", clientId: "c1", title: "Legs", date: day(n), createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [], ...extra });
const state = (t, client) => { app.set({ clientMode: !!client }); try { return fns.chipState(t); } finally { app.set({ clientMode: false }); } };

test("v355: every state keeps its chip on the calendar, in his app and the client's: finished green, still to do purple, skipped grey, missed red (filed after a week too), his Late cancel as skipped", () => {
  const cases = [
    ["finished", W(-2, { completedAt: at(-2) }), "done", "done"],
    ["still to do", W(2), "plan", "plan"],
    ["today", W(0), "plan", "plan"],
    ["missed, its first week", W(-3), "miss", "miss"],
    ["missed, filed to History after a week", W(-12, { skippedAt: at(-5), missed: true }), "miss", "miss"],
    ["skipped by the client", W(-1, { skippedAt: at(-1), missed: false, skipReason: "Sick" }), "skip", "skip"],
    ["his Late cancel", W(-1, { skippedAt: at(-1), missed: false, lateCancel: at(-1) }), "skip", "skip"],
    ["his Late cancel of a filed missed one: as skipped for him, Missed as she reads it", W(-12, { skippedAt: at(-5), missed: true, lateCancel: at(-5) }), "skip", "miss"],
  ];
  for (const [what, t, coach, client] of cases) assert.deepStrictEqual([state(t, false), state(t, true)], [coach, client], what);
});

test("v355: no calendar leaves a skipped or missed workout out (the client's week and month, and the day picker's months); VoiceOver hears it skipped", () => {
  assert.ok(js.includes("const dayWorkouts = ws.filter((t) => effDate(t) === key);"), "the week and the month");
  assert.ok(!js.includes("effDate(t) === key && !(t.skippedAt && !t.completedAt)") && !js.includes("if ((t.skippedAt && !t.completedAt) || (emptyGone(t)"), "no calendar filter on a skip left (the week and month's, the day picker's)");
  assert.ok(js.includes('c.className = "day-ev " + chipState(t) +'), "the chip takes its state");
  assert.ok(js.includes("list = dayList(c.id, key, !!preview).sort(byMade);"), "a busy day's list, tapped on the calendar, names them too (round 47: only the calendar's; the workout page's \"Also on\" pill lists what it counts, cal-r47.test.js)");
  assert.ok(js.includes('({ done: ", finished", miss: ", missed", skip: ", skipped", part: ", unfinished" }[chipState(t)] ||'), "VoiceOver: finished, missed, skipped (v397: and unfinished)");
});

test("v355 (his pick C): still to do in the app's purple by Apple Calendar's recipe (the colour at 25% over the page, its words darker; dark: the brand's own text colour); skipped takes the grey", () => {
  assert.ok(html.includes("--chip-todo: color-mix(in srgb, var(--brand) 25%, var(--surface)); --chip-todo-ink: color-mix(in srgb, var(--brand), #000 45%);"));
  assert.strictEqual((html.match(/--chip-todo-ink: var\(--brand-text\);/g) || []).length, 2, "dark, both blocks");
  assert.ok(html.includes(".day-ev.plan { background: var(--chip-todo); color: var(--chip-todo-ink); }") && html.includes(".day-ev.skip { background: var(--chip-plan); color: var(--chip-plan-ink); }"));
  assert.ok(html.includes(".pg-dot.skip { background: var(--chip-plan); color: var(--chip-grey); }"), "Progress's skipped dots stay grey, as before");
});

test("v355 (his pick 2 after the picture Three-ways.jpg): a mark for each state, so none is told by colour alone: \u2713 finished, \u2715 missed, the Skip symbol skipped (a Late cancel too); nothing crossed out; still to do has none", () => {
  assert.ok(html.includes('.day-ev.done .day-ev-t::before { content: "\\2713\\00a0"; }'), "finished: \u2713");
  assert.ok(html.includes('.day-ev.miss .day-ev-t::before { content: "\\2715\\00a0"; }'), "missed: \u2715");
  const sk = /\.day-ev\.skip \.day-ev-t::before \{[^}]*\}/.exec(html); assert.ok(sk && sk[0].includes("background: currentColor;") && sk[0].includes("M0 1.5 L9 8 L0 14.5 Z M11 1 h3 v14 h-3 Z"), "skipped: the triangle and bar, in the chip's ink");
  assert.ok(!/\.day-ev[^{]*\{[^}]*line-through/.test(html) && !/\.day-ev\.plan[^{]*::before/.test(html), "nothing crossed out; no mark on one still to do");
});
