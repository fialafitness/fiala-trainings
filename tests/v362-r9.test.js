// v362's check round 9 (checks-v316/v362/findings-r9/R9.txt): a Time package's days heads-up never dated in the future, west of Los Angeles late at night
// (R9-1) or for a Pause package bought ahead (R9-2). Runs v362-r9-day.mjs with TZ=Pacific/Honolulu at a fixed instant.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
test("R9-1, R9-2: the days heads-up is never dated after this device's today", () => {
  const line = execFileSync(process.execPath, [path.join(here, "v362-r9-day.mjs")], { encoding: "utf8", timeout: 120000, env: { ...process.env, TZ: "Pacific/Honolulu" } }).trim().split("\n").pop();
  assert.strictEqual(line, "ok,ok,ok");
});
