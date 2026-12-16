// v382 (the owner's "Yes, fix it" of 15 Dec 2026, to v381's check round 3, C3-1, older than v381): a double tap or double click on Complete set.
// Its own guard (`completeAt`) only kept the button itself from logging a second set; now its press also eats a second press for 350 ms wherever
// it lands (`askEat`), armed once the browser's own click on the switch behind the button has gone (that click flips the switch, the iPhone's
// tick). On the last open set the card folds and Finish workout comes up under the finger: the second press finished the whole workout unasked.
// Check round 1 (R1-1, R1-3): an eaten press moves no focus either (its mousedown's default is stopped too), so a later Enter or Space never
// finishes the workout or logs a set through the button the press landed on. Measured on the real page in headless Chrome (complete-dbl-probe.mjs,
// a process of its own). The first two fail on v381; the third fails on the build before check round 1 too. Check round 2 (R2-2): only a press begun
// after the window opened is stopped, so the message banner, which opens the window at its own tap's lift, keeps that tap's focus (the fourth
// fails on check round 1's build, which stopped every press in the window). Check round 3 (R3-1): only the banner's own tap keeps its press; any
// other press in a window is stopped whenever it began (the fifth fails on check round 2's build, which let a touch begun before the window go).
// Check round 4 (R4-1): a second tap inside the banner's own window is stopped too (the sixth fails without the rule's `pressAt` half).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), runs = new Map();
const run = (...args) => { const k = args.join(" "); if (!runs.has(k)) runs.set(k, JSON.parse(execFileSync(process.execPath, [path.join(here, "complete-dbl-probe.mjs"), ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop())); return runs.get(k); };
const LAST = [["dbl-touch", "her", "enter"], ["dbl-touch", "coach", ""], ["dbl-mouse", "coach", "space"]];
const MID = [["mid", "dbl-touch", "coach", "enter"], ["mid", "dbl-mouse", "coach", "space"], ["back", "dbl-touch", "her", "enter"]];

test("a double tap or double click on Complete last set: the second press lands on Finish workout, come up under it, and is eaten; the workout stays open until Finish workout is pressed (it finished unasked)", () => {
  for (const [mode, who, key] of LAST) {
    const r = run("last", mode, who, key), at = who + " " + mode + ": ";
    assert.strictEqual(r.error, undefined, at + r.error + " " + JSON.stringify(r.tried || []));
    assert.strictEqual(r.label, "Complete last set →", at + "the last open set");
    assert.deepStrictEqual(r.after.presses.map((x) => [x.at, x.passed]), [["complete", true], ["finish", false]], at + "the second press landed on Finish workout and went no further: " + JSON.stringify(r.after.presses));
    assert.deepStrictEqual([r.after.finished, r.after.cele, r.after.view, r.after.sets, r.after.done], [false, false, "training", 3, true], at + "the set logged once, the workout still open, no Congratulations");
    assert.strictEqual(r.after.ticks, 1, at + "the switch behind the button flipped once (the iPhone's tick)");
    assert.deepStrictEqual([r.later.finished, r.later.cele], [true, true], at + "Finish workout pressed on its own finishes, as always");
  }
});

test("a double tap on Complete set mid-way or on Back to set N, and a double click on a Mac: one set, one tick, the second press eaten; the button's next press logs the next set and ticks", () => {
  for (const [scene, mode, who, key] of MID) {
    const r = run(scene, mode, who, key), at = scene + " " + who + " " + mode + ": ";
    assert.strictEqual(r.error, undefined, at + r.error);
    assert.strictEqual(r.label, scene === "back" ? "Back to set 2" : "Complete set →", at + "the button pressed");
    assert.deepStrictEqual(r.after.presses.map((x) => [x.at, x.passed]), [["complete", true], ["complete", false]], at + "the second press landed on the button drawn again and went no further (it ticked again): " + JSON.stringify(r.after.presses));
    assert.deepStrictEqual([r.after.sets, r.after.ticks, r.after.button], [1, 1, "Complete set →"], at + (scene === "back" ? "back on set 2, nothing logged" : "set 1 logged") + ", one tick");
    assert.deepStrictEqual([r.later.sets, r.later.ticks], [2, 2], at + "the next press logs set 2 and ticks (the tick kept)");
  }
});

test("after a double press, the keyboard's place is not left where the eaten press landed: a later Enter or Space finishes nothing and logs nothing (check round 1, R1-1: Finish workout; R1-3, new in v382: the button drawn again)", () => {
  for (const [scene, mode, who, key] of [...LAST.filter((c) => c[2]).map((c) => ["last", ...c]), ...MID]) {
    const r = run(scene, mode, who, key), at = scene + " " + who + " " + mode + " then " + key + ": ";
    assert.strictEqual(r.error, undefined, at + r.error);
    assert.ok(!["finish", "complete"].includes(r.after.active), at + "the eaten press put the keyboard's place on " + r.after.active);
    assert.deepStrictEqual([r.keyed.sets, r.keyed.finished, r.keyed.cele], [r.after.sets, false, false], at + "the key did nothing (it " + (scene === "last" ? "finished the workout" : "logged a set") + ")");
  }
});

test("the message banner's own tap still gives it the keyboard's place, so Escape closes the opened message (check round 2, R2-2: its tap opens the 350 ms for its own click at its lift, and check round 1's build stopped that tap's own mousedown)", () => {
  const r = run("banner");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.after.open, r.after.active], [true, "msgBanner"], "the tap opened the message and gave the banner the keyboard's place (it stayed on the page)");
  assert.deepStrictEqual([r.keyed.open, r.keyed.hidden], [false, true], "Escape closed the opened message (it did nothing)");
});

test("a touch begun before the window opened and lifted in it moves no focus either: a later Enter logs nothing (check round 3, R3-1: a second tap begun before a busy page had opened the window kept its focus on the button drawn again)", () => {
  const r = run("early");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.after.sets, r.after.active], [1, "body"], "the mouse's press logged set 1, and the early touch's lift put the keyboard's place nowhere (it was on the button)");
  assert.strictEqual(r.keyed.sets, 1, "Enter logged nothing (it logged set 2)");
});

test("a second tap inside the window the banner's own tap opened (its close cross, about 150 ms later) is stopped like any other: the banner keeps the keyboard's place and Enter closes nothing (check round 4, R4-1: the banner's exception is its own tap's alone)", () => {
  const r = run("banner2");
  assert.strictEqual(r.error, undefined, r.error);
  assert.ok(r.gap > 0 && r.gap < 330, "the cross's press came inside the window: " + r.gap + " ms after the banner's tap");
  assert.deepStrictEqual([r.after.open, r.after.active], [true, "msgBanner"], "the message open, the keyboard's place still on the banner (it went to the close cross)");
  assert.deepStrictEqual([r.keyed.open, r.keyed.hidden], [true, false], "Enter closed nothing (it pressed the close cross)");
});
