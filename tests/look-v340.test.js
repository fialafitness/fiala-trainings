// v340 (the owner's picks of 4 Dec 2026: "Skip selected", and "if no exercise is selected ... instead of the second button just text select exercises
// to skip / The moment exercise is selected button shows"; then "I like my idea" and "Release"): the words stand at the button's height and place.
// The release measured it once in the browser; no test did. Here headless Chrome lays out the real Skip sheet (look-v340-probe.mjs, her look).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v340-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const same = (a, b) => ["x", "y", "w", "h"].every((k) => Math.abs(a[k] - b[k]) < 0.5);

test("v340: Skip on a superset not begun: \"Select exercises to skip\" stands where the button goes, at its height; one ticked, \"Skip selected\" takes exactly that place, and nothing below moves", () => {
  assert.ok(!P.error, P.error);
  assert.strictEqual(P.skip, "Skip superset"); assert.ok(P.sheet, "the Skip sheet opens");
  const words = P.none.find((x) => x.id === "esHint"), go = P.one.find((x) => x.id === "esGo");
  assert.ok(words && words.text === "Select exercises to skip", "nothing ticked: the words, no button: " + JSON.stringify(P.none.map((x) => x.text)));
  assert.ok(!P.none.some((x) => x.id === "esGo"), "no Skip selected button yet");
  assert.ok(go && go.text === "Skip selected", "one ticked: the button: " + JSON.stringify(P.one.map((x) => x.text)));
  assert.ok(!P.one.some((x) => x.id === "esHint"), "the words gone");
  assert.ok(same(words.box, go.box), "the words' place and height are the button's: " + JSON.stringify([words.box, go.box]));
  assert.strictEqual(words.font, go.font, "in the button's size of words");
  const below = (s) => s.filter((x) => x.id !== "esHint" && x.id !== "esGo").map((x) => x.id + "@" + x.box.y);
  assert.deepStrictEqual(below(P.one), below(P.none), "the buttons under it stay where they were");
});
