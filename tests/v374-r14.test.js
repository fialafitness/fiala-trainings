// v374, check round 14 (N-1): a record that shuts or opens drops the swipe back's picture of the Clients page itself, never one of a settings
// page opened from it (Catalog, Exercises, an exercise: they hold nothing of a child) (v374-r14-probe.mjs). Fails on the code before round 14.
// Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));

test("v374 round 14 (N-1) in the real page (v374-r14-probe.mjs): a parent's Agree for a child keeps the pictures of Catalog and Exercises; only the Clients page's goes", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r14-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.ok(!P.error, "no probe error: " + P.error);
  assert.deepStrictEqual([P.start.miaCanPlan, P.agreed.miaCanPlan, P.onExercise.page.open], [false, true, "exercise"], "(the setup: Mia opened by Jane's Agree while he was on an exercise)");
  assert.ok(!P.agreed.shots.includes("clients//////||") && P.agreed.shots.includes("clients//////|catalog|") && P.agreed.shots.includes("clients//////|exercises|"), "the Clients page's picture dropped, the settings pages' kept: " + JSON.stringify(P.agreed.shots));
  assert.deepStrictEqual([P.swipeToExercises.held && P.swipeToExercises.held.secs[0], P.swipeToCatalog.held && P.swipeToCatalog.held.secs[0]], ["vExercises", "vCatalog"], "the swipe back shows them");
});
