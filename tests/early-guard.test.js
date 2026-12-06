// v303 (the audit of 15 Nov 2026, its #13): the Finish early sheet (and since v334 its Skip) keeps the other questions' guards. Until now only
// integrity.test.js's source-text lines stood for it, and finish-part-probe.mjs waits 400 ms before every tap, so the guard was never met.
// Here the real app code plays a double tap on the probe's own clock (early-guard-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "early-guard-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("v303 (#13): the second tap of the double tap that opened Finish early (100 ms on) finishes nothing, picks no reason and closes nothing; Cancel has the focus", () => {
  const g = P.guard; assert.ok(g.opened, "the sheet opens");
  assert.deepStrictEqual(g.go100, { up: true, rows: ["a:2:open:2"] }, "Finish early: not taken");
  assert.ok(g.focus, "Cancel has the focus, as every question's");
  assert.strictEqual(g.reason100, "false", "a reason: not picked");
  assert.strictEqual(g.keep100, true, "Cancel: not taken"); assert.strictEqual(g.dim100, true, "the dim: not taken");
  assert.deepStrictEqual(g.go400, { up: false, rows: ["a:2:done:2"] }, "350 ms on, Finish early finishes at the 2 sets logged");
});

test("v303 (#13): a keyboard's Enter or VoiceOver's activation is taken at once; Cancel after the guard closes the sheet and changes nothing", () => {
  assert.deepStrictEqual(P.keys, { up: false, rows: ["a:2:done:2"] });
  assert.deepStrictEqual(P.cancel, { up: false, rows: ["a:2:open:2"] });
});
