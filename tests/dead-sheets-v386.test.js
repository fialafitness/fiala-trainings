// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"; found by reading every line for a way the page can stop
// taking touches): two sheets could come up over the whole page with no state of their own behind them. Each draws itself before it shows, the
// drawing closes it when what it was opened for is gone, and the opener then showed it anyway; every way out (the cross, Cancel, the dim,
// Escape) asks for the sheet's state first, so nothing closed it: a screen that takes no touch until the app is started again.
//  - the note sheet ("Note to …", "Note or video"): a workout on screen with the caret in a set's box (so a sync's redraw of its cards waits),
//    one of its exercises deleted on another device, then a tap on that exercise's note button, still on screen;
//  - the day picker: opened for something its own `ok` already refuses (a client deleted on his other device while her row was still listed
//    under a template's Use for a client).
// The real page in headless Chrome, each scene in a process of its own (dead-sheets-v386-probe.mjs). All three fail on v385.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (scene) => JSON.parse(execFileSync(process.execPath, [path.join(here, "dead-sheets-v386-probe.mjs"), scene], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

for (const who of ["coach", "client"]) {
  test("v386: a note button on a card whose exercise has left the workout opens no dead sheet (" + (who === "coach" ? "his app" : "her app") + "): the page still takes taps, and Back goes back", () => {
    const r = run("posts-" + who);
    assert.ok(!r.error, r.error);
    assert.strictEqual(r.caret, true, "the caret is in a set's box");
    assert.deepStrictEqual(r.stale, { rowsNow: ["a"], noteButtons: 2 }, "the workout holds one exercise; the page still shows both cards");
    assert.strictEqual(r.tap.ps, null, "the sheet has no state");
    assert.deepStrictEqual(r.after.sheets, [], "and is not shown (v385: shown, with no state)");
    assert.strictEqual(r.after.held, false, "nothing holds the page");
    assert.strictEqual(r.after.under, "page", "a finger in the middle of the screen meets the page");
    assert.deepStrictEqual(r.after.marks, [], "no sheet marked as up on the page");
    assert.strictEqual(r.backTap.view, "client", "a real tap on Back goes back (v385: the dead sheet took it)");
    assert.deepStrictEqual(r.opens, { up: true, mark: true, closed: true, markAfter: false }, "the sheet still opens on an exercise that is there (the page marked while it is up), and its cross closes it");
    assert.deepStrictEqual(r.errors, []);
  });
}

test("v386: the day picker opened for something already gone does not come up at all (v385: it covered the page, dead, after an error); one that may open still does, and Cancel closes it", () => {
  const r = run("picker");
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.threw, null, "no error thrown");
  assert.deepStrictEqual(r.after.sheets, []);
  assert.strictEqual(r.after.held, false);
  assert.strictEqual(r.after.under, "page");
  assert.deepStrictEqual(r.errors, []);
  assert.deepStrictEqual(r.opens, { up: true, closed: true });
});
