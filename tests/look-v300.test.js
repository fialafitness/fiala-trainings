// v300 (his ask, 15 Nov 2026): the client card's sign-in email and phone read grey while they are not being typed in, and in ink while typing;
// and the Health details wheel's rows lost their will-change (each row its own layer: the weight wheel stuttered on an iPhone).
// Until now only health.test.js pinned the CSS rule's text. Here Chrome lays out the real page (look-v300-probe.mjs): the rule must win on the real
// boxes (since v335 on the card's Personal details page), at rest and with the caret in them.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v300-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const W = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v300w-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());

test("v300: the card's email and phone are grey (the page's tertiary text) while not typed in, and in ink while the caret is in them", () => {
  assert.ok(!P.error, P.error);
  assert.notStrictEqual(P.ink, P.tert, "ink and grey differ");
  for (const id of ["cEmail", "cPhone"]) {
    const f = P[id]; assert.ok(f && f.shown && f.value, id + ": shown, with the client's own " + (id === "cEmail" ? "email" : "phone"));
    assert.strictEqual(f.rest, P.tert, id + ": grey at rest");
    assert.ok(f.focused, id + ": the caret in it"); assert.strictEqual(f.typing, P.ink, id + ": ink while typing");
  }
});

test("v300: a Health details wheel's rows no longer each ask for a layer of their own (will-change on every row made the weight wheel stutter on an iPhone)", () => {
  assert.ok(!W.error, W.error); assert.ok(W.wheel && W.rows === 30, "the real wheel, 30 rows");
  assert.deepStrictEqual(W.willChange, ["auto"], "no row asks for a layer");
});
