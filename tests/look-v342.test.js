// v342 (the detail check of 4 Dec 2026; the owner's iPhone that night: "nobody is able to respond since there is nowhere to write", and on the iOS
// 27.2 simulator "Answer Jane" was cut off at the foot of the opened banner's box until a key was typed): the box sizes itself as it opens. Until now
// revB-back.test.js held a regex over bnExpand's source. Here headless Chrome lays out the real banner, opened by a real tap (look-v342-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v342-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

test("v342 (the detail check, simulator S1): the opened banner's answer box is as tall as its words the moment it opens: \"Answer Jane\" whole, and a two-line draft whole, before any key", () => {
  assert.ok(!P.error, P.error);
  for (const k of ["empty", "draft"]) { const r = P[k]; assert.ok(r && !r.error && r.open, k + ": opened " + JSON.stringify(r)); }
  assert.strictEqual(P.empty.placeholder, "Answer Jane");
  assert.ok(P.empty.h >= P.empty.need, "the box shows its whole hint: " + P.empty.h + " tall for " + P.empty.need);
  assert.strictEqual(P.draft.value, "Keep your chest up\nand go a little lower", "his draft back in the box");
  assert.ok(P.draft.lines >= 2 && P.draft.h >= P.draft.need, "two lines, both shown: " + P.draft.h + " tall for " + P.draft.need);
});
