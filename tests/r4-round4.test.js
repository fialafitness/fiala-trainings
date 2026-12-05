// Round 4 check (4 Dec 2026): the box let go as the app is put away (a phone), and unstick() as it comes back: only the box still selected then is let go.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (env) => JSON.parse(execFileSync(process.execPath, [path.join(here, "r4-p1.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, ...env } }).trim().split("\n").pop());
const O = run({}), K = run({ DESK: "1" });
test("a phone: the box is let go as the app is put away, its words kept; a box still selected with no keyboard as it comes back is let go, the page measured again", () => {
  assert.deepStrictEqual([O.A.hidBlur, O.A.words], [1, "135"]);
  assert.deepStrictEqual(O.C, { blurred: 1, words: "Keep the elbows in", meta: 0, metaBack: "width=device-width, initial-scale=1, viewport-fit=cover", scrolls: [] });   // (the viewport re-set and the scroll in place, unproven on an iPhone (round 4 F2), are gone: the box let go is the fix)
  assert.deepStrictEqual(O.C2, { blurred: 0, meta: 0, scrolls: 0 }, "the keyboard up: kept, nothing moved");
});
test("F1: a box tapped after coming back keeps its keyboard, its size known or not yet (and on a phone whose page shrinks with its keyboard)", () => {
  assert.deepStrictEqual([O.A.at450, O.A.focused], [0, true]);
  assert.deepStrictEqual(O.A2, { blurred: 0, focused: true });
  assert.deepStrictEqual(O.B, { blurred: 0, focused: true });
});
test("a computer (deskOn): nothing is let go, as before", () => {
  assert.strictEqual(K.desk, true); assert.deepStrictEqual([K.A.hidBlur, K.A.focused, K.C.blurred, K.C.meta], [0, true, 0, 0]);
});
