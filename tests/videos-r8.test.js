// Check round 8 of v337 (a clean round): round 7's two lines where they meet older code: a too-old video with no words left to expireOld (her deletion goes, paused or not; a Sign out sends nothing empty, so a copy the server holds with its video still plays; her set logged meanwhile lands; nothing loops), and the sweep's rule for a stored post that names no video. The scenarios run in their own process (videos-r8-probe.mjs): they install a stand-in IndexedDB.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("form videos (check round 8): a too-old video with no words is deleted for both by the next pass, paused or not; a Sign out sends nothing empty; the sweep keeps a stored video 7 days from its stamp", () => {
  let out = "";
  try { out = execFileSync(process.execPath, [path.join(here, "videos-r8-probe.mjs")], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); assert.fail(out.split("\n").filter((l) => /FAIL|Error/.test(l)).join("\n") || out.slice(-2000)); }
  assert.match(out, /\n6 passed, 0 failed/);
});
