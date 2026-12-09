// v365's check round 5 (checks-v316/v365/findings-r5/R5.txt), on the real page in headless Chrome (v365-r5-probe.mjs, Los Angeles): R5-1, what she has open
// when his later Starts closes her app (a row's Skip sheet or day picker and Skip all's question on her own page, the note sheet on a workout page, a preview
// mid-slide) closes with it, nothing skipped or moved; R5-2, his own Skip all is no news to him (the workouts of her closed days read "Skipped" in his
// Notifications, plain misses too, older than v365). Each fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r5-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));

test("R5-1: her app with a row's Skip sheet, a row's day picker, Skip all's question, the note sheet or a preview mid-slide open when his later Starts comes by sync: each closes with her page", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.rowSkip, { up: true, paused: true, open: false, skipped: false });
  assert.deepStrictEqual(o.rowResched, { up: true, paused: true, open: false });
  assert.deepStrictEqual(o.skipAll, { up: true, paused: true, open: false, skipped: [false, false] });
  assert.deepStrictEqual(o.notes, { up: true, view: "client", open: false });
  assert.deepStrictEqual(o.slide, { mid: true, pv: false, open: false, paused: true });
});

test("R5-2: his own Skip all is no news to him: the workouts of her closed days stay out of his Notifications, and plain misses go out of them", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.hisHidden, { before: [], after: [] });
  assert.deepStrictEqual(o.hisPlain, { before: ["miss:Tue legs", "miss:Wed upper"], after: [] });
});
