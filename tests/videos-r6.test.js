// Check round 6 of v337 (R6-1, R6-2): a video that never went up is delivered when the app next runs (its 7 days from the server's stamp);
// a too-old video's files are removed only once the rule's answer shows the server does not hold it with its video. The scenarios run in
// their own process (videos-r6-probe.mjs): they install a stand-in IndexedDB.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("form videos (check round 6): a late video still goes with its video; a too-old one's files go only when the server does not hold it", () => {
  let out = "";
  try { out = execFileSync(process.execPath, [path.join(here, "videos-r6-probe.mjs")], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); assert.fail(out.split("\n").filter((l) => /FAIL|Error/.test(l)).join("\n") || out.slice(-2000)); }
  assert.match(out, /\n11 passed, 0 failed/);
});
