// v364's check round 10 (checks-v316/v364/findings-r10/R10.txt): every tap that takes the page from under the finger, swept in one pass; the eight,
// older than v364, whose double tap's second CHANGED something now eat it (askEat). The test fails on the build before the fixes (there the
// second tap deleted the client, finished the workout again, logged sets). Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r10-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));
const view = (id) => JSON.stringify({ name: "training", id });

test("R10-1: a double tap on Delete Client (his view, right where the question's red Delete comes up) only asks: the client stays", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.delClient, { seen: 1, client: true, up: true, over: true });
});

test("R10-2 to R10-4: a double tap on Undo after Finish (her app) reopens the workout once; on Start this exercise and Resume this exercise it logs nothing", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.undo, { seen: 1, finished: false }, "R10-2: Undo");
  assert.deepStrictEqual(o.startNow, { seen: 1, logged: 0 }, "R10-3: Start this exercise");
  assert.deepStrictEqual(o.resume, { seen: 1, logged: 1 }, "R10-4: Resume this exercise (her one set before stays one)");
});

test("R10-5 to R10-8: a double tap on Unread's row, the preview's Start workout, a lifted row, the Alternatives sheet's Done and the Instructions sheet's Cancel opens or closes once and changes nothing on the workout under it", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.unread, { seen: 1, view: view("tm"), logged: 0, marks: "I I I I" }, "R10-5: Unread's row");
  assert.deepStrictEqual(o.pvGo, { seen: 1, view: view("t1"), logged: 2 }, "R10-6: the preview's Start workout (her two sets before stay two)");
  assert.deepStrictEqual(o.lift, { seen: 1, view: JSON.stringify({ name: "client", id: "c1" }), preview: "Start Workout", logged: 0 }, "R10-7: the lifted row, its preview (v405)");
  assert.deepStrictEqual(o.liftBegun, { seen: 1, view: view("t1"), preview: "", logged: 2 }, "R10-7: the lifted row of one begun, the workout");
  assert.deepStrictEqual(o.alts, { seen: 1, sheet: false, logged: 0, marks: "I I I I" }, "R10-8: Alternatives' Done");
  assert.deepStrictEqual(o.note, { seen: 1, sheet: false, logged: 0, marks: "I I I I" }, "R10-8: Instructions' Cancel (since v389 the X at its top: nothing typed, it closes at once)");
});
