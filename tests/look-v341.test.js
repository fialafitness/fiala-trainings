// v341 (the owner's asks of 4 Dec 2026: "I need something like notification ... a little bubble ... glass effect same size of apple banner ... if I click
// on it it enlarges to see the full message ... option to close or see it in messages", then "Release") and its check round's fixes. Since v344 (his
// ask) it comes in at the top. Until now nothing measured it and no test drove these fixes. Here headless Chrome plays them on the real page
// (look-v341-probe.mjs, made-up people): a message brought in as a sync brings it, real taps on the banner, and VoiceOver's click with no pointer.
// Not here: its height (79 with two lines on the simulator) depends on Inter, which this offline page cannot load; and F8 (the page not moving as the
// answer box takes the focus) is WebKit's own scrolling, seen only on the simulator or an iPhone.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v341-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + (P[k] && P[k].error)); return P[k]; };
const alpha = (c) => { const m = /\/\s*([\d.]+)\s*\)$/.exec(c || "") || /rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(c || ""); return m ? Number(m[1]) : /^rgb\(/.test(c || "") ? 1 : 0; };

test("v341 (his ask of 4 Dec 2026): the message banner is Apple's: 386 wide, 8 from each side, 25 round, in the tab bar's own glass; opened, it is more solid and the page behind is dimmed", () => {
  const r = ok("look");
  assert.ok(r.news.cur && r.closed.shown, "her note brings the banner");
  assert.deepStrictEqual([r.closed.box.x, r.closed.box.w, 402 - r.closed.box.r, r.closed.radius], [8, 386, 8, "25px"], "Apple's banner on a 402-point phone");
  assert.deepStrictEqual([r.closed.frost, r.closed.frostOn, r.closed.tone, r.closed.toneOn], [r.closed.bar.frost, r.closed.bar.frostOn, r.closed.bar.tone, r.closed.bar.toneOn], "the tab bar's frost and tone");
  assert.ok(!r.closed.dim.shown, "nothing dimmed while it is only a banner");
  assert.ok(r.opened && r.opened.open && r.open.role === "dialog", "a tap opens it");
  assert.ok(alpha(r.open.tone) > alpha(r.closed.tone) && alpha(r.open.tone) >= 0.8, "opened: more solid (" + r.closed.tone + " to " + r.open.tone + ")");
  assert.ok(r.open.dim.shown && alpha(r.open.dim.bg) > 0, "the page behind dimmed: " + r.open.dim.bg);
  assert.deepStrictEqual([r.open.box.x, r.open.box.w, r.open.radius], [8, 386, "25px"], "opened in the same place and width");
});

test("v341 (check round F10): VoiceOver's activate (a click with no pointer) opens the banner", () => {
  const r = ok("vo");
  assert.ok(r.news.cur && !r.news.open);
  assert.ok(r.opened.open, "opened"); assert.strictEqual(r.role, "dialog");
});

test("v341 (check round F2): the banner's conversation icon while a template has unsaved changes: the template stays on screen and its Unsaved bar nudges (never a blank screen)", () => {
  const r = ok("draft");
  assert.deepStrictEqual(r.ready, { reps: true, dirty: true, bar: true }, "a template with a change not saved, its bar up");
  assert.ok(r.news.cur && r.opened.open, "another client's note, opened");
  assert.deepStrictEqual(r.after, { view: "training/tp1", shown: ["vTraining"], held: true, nudge: true, bar: true });
});

test("v341 (check round F5): leaving an exercise page with unsaved changes through the banner's conversation icon asks first, as Back does; Cancel keeps the page and the change", () => {
  const r = ok("exercise");
  assert.deepStrictEqual(r.ready, { page: "exercise", name: "Back squat (high bar)" });
  assert.ok(r.opened.open);
  assert.strictEqual(r.asked, "Discard the changes?");
  assert.deepStrictEqual(r.cancel, { page: "exercise", name: "Back squat (high bar)", shown: ["vExercise"] });
});

test("v341 (check round F9): his answer typed in the opened banner stays, the banner up, when its workout was deleted meanwhile (it vanished without a word)", () => {
  const r = ok("gone");
  assert.ok(r.opened.open);
  assert.deepStrictEqual(r.after, { open: true, shown: true, box: "Go a little lower next time" });
});
