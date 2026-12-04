// Form videos, check round 3 of v337 (R3-1: a 'paused' refusal holds back only that exercise's posts, her deletions on the next ones still go; R3-2: her deletion that waited reaches a workout the coach deleted and takes her words out of what he kept; R3-3's queue across relaunches while paused). The scenarios run in their own process (videos-r3-probe.mjs): they install a stand-in IndexedDB. Its stand-in server follows client-videos.sql's client_row_post_del for a workout gone (R3_KEPTDEL=0 runs it as before that SQL).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("form videos (check round 3): paused, her deletion on another exercise still goes; her deletion waiting on a workout he deleted takes her words out of what he kept; a waiting note survives relaunches and goes once", () => {
  let out = "";
  try { out = execFileSync(process.execPath, [path.join(here, "videos-r3-probe.mjs")], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); assert.fail(out.split("\n").filter((l) => /FAIL|Error/.test(l)).join("\n") || out.slice(-2000)); }
  assert.match(out, /\n4 passed, 0 failed/);
});
