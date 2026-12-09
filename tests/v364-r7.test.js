// v364's check round 7 (checks-v316/v364/findings-r7/R7.txt): R7-1, the report's Month menu (the app's own since v364) did not eat a double press's
// second, so it landed on the report sheet under the month picked: Include your notes turned on (his private notes in the PDF if he then shared it),
// the report shared at once, or the sheet closed. Every menu pick eats it now, the pop-ups of the package builder and Time Away too (popOpen). The test
// fails on the build before its fix. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));

test("R7-1: a double click on the month lying over Include your notes (a Mac window, 900 by 640) picks that month and nothing else: the notes stay off, nothing is shared, the sheet stays up; a double click on Pause in the builder's When it's done passes nothing to the sheet under it", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v364-r7-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.ok(out.spot, "a month row lies over one of the sheet's controls");
  assert.deepStrictEqual(out.report, { sheet: true, picked: true, notes: "false", shared: 0, through: 0 }, "the report (row over " + out.spot + ")");
  assert.deepStrictEqual(out.builder, { picked: "pause", through: 0 }, "the builder's pop-up");
});
