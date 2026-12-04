// Form videos, check round 1 of v337: V-1 (a video waiting to go up stays with its workout on her phone until it goes or is refused), V-2 (a note waiting for a missing rule never holds the coach's changes back), V-3 (a Sign out waits for a removal of video files still waiting), and the 6-hour sweep. The scenarios run in their own process (videos-r1-probe.mjs): they install a stand-in IndexedDB.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("form videos (check round 1): her video waiting stays with its workout until it goes or is refused, and its phone copy goes then; a note waiting for a missing rule never holds the coach's changes back; Sign out waits for a removal of video files; the sweep", () => {
  let out = "";
  try { out = execFileSync(process.execPath, [path.join(here, "videos-r1-probe.mjs")], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); assert.fail(out.split("\n").filter((l) => /FAIL|Error/.test(l)).join("\n") || out.slice(-2000)); }
  assert.match(out, /\n5 passed, 0 failed/);
});
