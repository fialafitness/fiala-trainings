// v364's check round 13 (checks-v316/v364/findings-r13/R13.txt): R13-1, on a package counted in months that pauses, begun on a 29th-31st and paid
// ahead, an Ends a month or so into a later stretch begun on a shorter month's last day read a day apart in the Ends days' line ("30 days") and in
// the grey line after Done ("1 month."): Done lays her stretch anew from its first day (round 5's R5-3) and counts her months from there, while the
// line counted them on the plan as it was. The line now reads the plan Done saves. The test fails on the build before its fix. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));

test("R13-1: the Ends days' line and the grey line after Done say the same length (a Pause package of months begun on a 29th-31st, laid anew from her stretch)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r13-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual([out.line, out.foot], [out.saved, out.saved], "the line before Done and the grey line after it (the plan as it was said: " + out.was + ")");
});
