// Check round 4 of v337 (R4-1): her deletion on a workout the coach deleted (client_row_post_del takes her words out of notes.kept and names them in
// notes.keptGone) stays done when his save of her record had its answer lost and tries again, and when it lands between his workout's deletion and his
// save of her record (the known limit of round 3). The probe runs in its own process; its stand-in server follows client-videos.sql (R4_TOMB=1).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "kept-r4-probe.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, R4_TOMB: "1" } }).trim().split("\n").pop());
test("(check round 4, R4-1) her deletion on a workout he deleted: his retry after a lost answer, or his save landing after it, never writes her words back", () => {
  assert.deepStrictEqual([r.control.onServer, r.control.here], [["Ignore my last message, personal stuff"], ["Ignore my last message, personal stuff"]], "his Delete keeps her note (nothing deleted)");
  assert.deepStrictEqual([r.herDeletionBetween.onServer, r.herDeletionBetween.here, r.herDeletionBetween.waiting], [[], [], false], "the lost answer's retry");
  assert.deepStrictEqual([r.window.onServer, r.window.here, r.window.waiting, r.window.log], [[], [], false, ["Knee history"]], "her deletion before his save of her record lands");
});
