// v386 (found by reading every line for a way the page can stop taking touches, 18 Dec 2026): "Use here" took no click on the page a window shows
// after Fiala moved to another window, when the note sheet was open in it as it lost Fiala, or when a question of its own came due after the
// loss: each sheet of main.js makes the page's other parts inert while it is up, #oneWin among them, and nothing gave it back. The window stayed
// out of reach for as long as the other one kept Fiala. win.js now keeps its page in reach (as it is shown, and at each 2-second look), and
// the window that loses Fiala closes its note sheet with its other sheets (main.js closeUp).
// The real page in headless Chrome, each scene in a process of its own (win-usehere-v386-probe.mjs). "posts" and "late" fail on v385.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (how) => JSON.parse(execFileSync(process.execPath, [path.join(here, "win-usehere-v386-probe.mjs"), how], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

test("v386: a window that loses Fiala with the note sheet open: the sheet closes, and Use here takes the tap", () => {
  const r = run("posts");
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.opened.sheet, true, "the note sheet was up"); assert.strictEqual(r.taken, true, "another client of the browser took the lock");
  assert.deepStrictEqual(r.lost, { lost: true, coverShown: true, coverInert: false, noteSheetShown: false, under: "owUse" });
  assert.strictEqual(r.heard, true, "the tap on Use here is heard (v385: it fell through to the page)");
});

test("v386: a question asked by the window's own timer after it lost Fiala leaves Use here in reach by the next 2-second look", () => {
  const r = run("late");
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.late.inertRightAfter, true, "the question's sheet took the page out of reach, as every sheet does");
  assert.strictEqual(r.lost.coverInert, false, "given back at the next look"); assert.strictEqual(r.lost.under, "owUse");
  assert.strictEqual(r.heard, true);
});

test("v386: with nothing open, as before: Use here takes the tap", () => {
  const r = run("none");
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.lost, { lost: true, coverShown: true, coverInert: false, noteSheetShown: false, under: "owUse" });
  assert.strictEqual(r.heard, true);
});
