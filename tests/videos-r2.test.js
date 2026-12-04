// Form videos, check round 2 of v337 (R2D-1..3): a paused client's notes and videos wait on her phone and go once her access is back (a stored
// one resent while paused keeps its files); a workout the coach deleted leaves her phone even with her deletion or note still waiting. The
// scenarios run in their own process (videos-r2-probe.mjs): they install a stand-in IndexedDB.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("form videos (check round 2): paused, her posts wait; a deleted workout with her post or deletion waiting leaves her phone", () => {
  let out = "";
  try { out = execFileSync(process.execPath, [path.join(here, "videos-r2-probe.mjs")], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); assert.fail(out.split("\n").filter((l) => /FAIL|Error/.test(l)).join("\n") || out.slice(-2000)); }
  assert.match(out, /\n8 passed, 0 failed/);
});
