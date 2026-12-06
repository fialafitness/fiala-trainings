// v339 (the owner's asks of 4 Dec 2026, after v338 went live: "for both client and coach it always needs to open in message conversation, taping the
// name in the conversation mode will take both to the workout with the note open ... every back button only takes you one step back"), its check
// round's F3: her tap on a note deleted under her finger opened nothing she could see (the workout drawn under her Notes page, still up). The commit
// added tests for its other two fixes only. Here headless Chrome plays it in her app (look-v339-probe.mjs, a made-up client).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v339-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + (P[k] && P[k].error)); return P[k]; };

test("v339 (check round F3): her tap on a note deleted under her finger opens its workout properly, her Notes page gone; Back to her Notes", () => {
  const t = ok("there");
  assert.deepStrictEqual([t.onNotes, t.tapped.page, t.back.page], ["cnotes", "post", "cnotes"], "with the note there, the row opens its conversation, and Back comes back to her Notes");
  const r = ok("gone");
  assert.strictEqual(r.onNotes, "cnotes");
  assert.deepStrictEqual(r.tapped, { page: false, view: "training", shown: ["vTraining"] }, "the workout, on screen: " + JSON.stringify(r.tapped));
  assert.deepStrictEqual(r.back, { page: "cnotes", view: "client", shown: ["vCoachNotes"] }, "one step back: her Notes");
});
