// Check rounds 4 and 5 of v337: a video still waiting on her phone 7 days after she sent it (a pause, no signal) is never delivered, as the policy promises: her words go alone, its files and the phone's copy go (round 5 replaced round 4's re-upload, R4-2); a note sent on time uploads nothing twice; a launch removes the phone's copies of videos already sent (R5-5). The scenarios run in their own process (videos-r4-probe.mjs): they install a stand-in IndexedDB.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("form videos (check rounds 4 and 5): a video still waiting 7 days after she sent it goes no further, her words alone are delivered, its files and the phone's copy go; one sent on time uploads nothing twice; a launch tidies the phone's copies of sent videos", () => {
  let out = "";
  try { out = execFileSync(process.execPath, [path.join(here, "videos-r4-probe.mjs")], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { out = String(e.stdout || "") + String(e.stderr || ""); assert.fail(out.split("\n").filter((l) => /FAIL|Error/.test(l)).join("\n") || out.slice(-2000)); }
  assert.match(out, /\n5 passed, 0 failed/);
});
