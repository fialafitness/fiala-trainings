// v333 (his pick B, 2 Dec 2026: every way of using a template stays on it, with a note "Added to <client>" and Show or Open): the note goes after
// 5 seconds or at a touch anywhere else, and waits while a mouse rests on it (his Mac) or the keyboard's place is in it; it sits in the tab bar's
// glass and place beside the +, above a template's Unsaved changes bar, hidden while the keyboard is up. after-use.test.js drives Show and Open;
// the timer and the touches were a line of code each, the look pinned CSS. Here the real code runs on the probe's own clock
// (added-note-probe.mjs) and headless Chrome lays out the real note (look-v333-probe.mjs), made-up people.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const T = run("added-note-probe.mjs"), L = run("look-v333-probe.mjs");

test("v333: the note goes by itself after 5 seconds (still there at 4.9), and at once at a touch anywhere else; a touch on the note itself keeps it", () => {
  assert.ok(!T.missing, "the note after a template is used");
  assert.deepStrictEqual(T.timer, { shown: true, at4900: true, at5100: false });
  assert.deepStrictEqual(T.touchElse, { shown: true, after: false }, "a touch elsewhere");
  assert.deepStrictEqual(T.touchNote, { shown: true, after: true, later: false }, "a touch on it: it stays while the finger is down (v387, check round 21, AO-1: past its 5 seconds), then goes on time from the lift");
  assert.deepStrictEqual(T.lostLift, { shown: true, held: true, later: false }, "a lift the page never hears (the app put away with the finger down): it goes on time once the page is out of sight");
});

test("v333: it waits while a mouse rests on it or the keyboard's place is in it, and goes 5 seconds after they leave; a finger passing over it is no rest", () => {
  assert.ok(!T.missing, "the note");
  assert.deepStrictEqual(T.mouse, { shown: true, resting10s: true, after4900: true, after5100: false });
  assert.deepStrictEqual(T.keys, { shown: true, focused10s: true, after: false });
  assert.deepStrictEqual(T.finger, { shown: true, at5100: false });
});

test("v333: on an iPhone the note sits in the tab bar's place (21 in, 21 from the foot, 60 tall, room for the + beside it) in its glass; Show or Open in the app's purple, 44 tall; above Unsaved changes; hidden under the keyboard", () => {
  assert.ok(!L.error, L.error); assert.ok(L.note, "the note");
  assert.deepStrictEqual([L.note.x, L.vh - L.note.b, L.note.h], [21, 21, 60], "the tab bar's place");
  assert.ok(L.vw - L.note.r >= 95 - 0.5, "room for the + (60) and its 21, 14 apart");
  assert.ok(/^Added to Jane Smith/.test(L.words) && /Open$/.test(L.words), L.words);
  assert.deepStrictEqual([L.go.text, L.go.box.h, L.go.color], ["Open", 44, L.go.brand], "Open: 44 tall, purple");
  assert.deepStrictEqual([L.glass.before, L.glass.after], [L.glass.frost, L.glass.tone], "the tab bar's glass");
  assert.strictEqual(L.vh - L.draft.b, 79 + 34, "above a template's Unsaved changes bar");
  assert.strictEqual(L.kb, "hidden", "the keyboard has the foot");
});
