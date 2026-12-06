// v334 (Finish early on a superset, tri-set or giant set; its check round 1): from the keyboard (a Mac, VoiceOver), after "Finish 2 & keep going"
// the card stays open and the keyboard's place lands on its Finish early button again (drawn anew, the place went to the page). No test read the
// focus after the sheet. Here the real app code plays it on the probe's own clock (finish-keys-probe.mjs, finish-part-probe.mjs's stand-ins).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "finish-keys-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("v334 (check round 1): Finish early from the keyboard, two of a giant set's exercises ticked, Enter: they finish, the card goes on, and the keyboard's place is on its Finish early button again, shown", () => {
  const k = P.keys; assert.ok(k.up, "the sheet opened from the keyboard");
  assert.deepStrictEqual(k.rows, ["sq:4:done:4", "g1:2:done:2", "g2:2:done:2", "g3:2:open:2", "g4:2:open:2"], "the two ticked finish at their 2 sets");
  assert.ok(!k.after && k.stillGoing, "the sheet closed, the card goes on");
  assert.ok(k.onCardButton, "the keyboard's place on the card's Finish early"); assert.ok(k.visible, "with its ring shown");
});
