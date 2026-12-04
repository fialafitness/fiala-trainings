// Check round 7 of v337 (R7-1, R7-2): a too-old video with no words is only ever expireOld's (deleted for both), never sent with an empty body
// (the rule refuses it before it looks the post up); a file whose stored post names no video goes 7 days after it went up. The scenarios run
// in their own process (videos-r7-probe.mjs): they install a stand-in IndexedDB.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("form videos (check round 7): upAt and old stay on the phone; a too-old video's files never outlive its 7 days, and a post the server shows with a video has its files", () => {
  let out = "";
  try { out = execFileSync(process.execPath, [path.join(here, "videos-r7-probe.mjs")], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); assert.fail(out.split("\n").filter((l) => /FAIL|Error/.test(l)).join("\n") || out.slice(-2000)); }
  assert.match(out, /\n6 passed, 0 failed/);
});
