// v335 (the check round of 2 Dec 2026): the card's plan controls moved onto the client card's own Plan & Access page (the owner's pick: the card laid out as
// Fitness's Account). Their handlers repainted only while the card itself was up, so on the new page +4 weeks moved the date twice with the box showing the
// first (8 weeks given unseen) and Paused saved with the switch left on Active. They now repaint on the card or any of its pages (cardOpen in main.js).
// The page plays in plan-page-probe.mjs (the real app/main.js) in its own process.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "plan-page-probe.mjs")], { encoding: "utf8", timeout: 90000, cwd: here }).trim().split("\n").pop());

test("Plan & Access: the page opens over the card; Ends (v364; +4 weeks before) shows the date it saves, every time; Paused moves the switch it saves", () => {
  assert.deepStrictEqual([r.onCard.page, r.planPage.page], [{ open: "card", from: false }, { open: "plan", from: "card" }]);
  for (const k of ["onCard", "planPage", "afterPlus4", "afterPlus4Again"]) assert.strictEqual(r[k].box, r[k].rec, k + ": the box shows the plan's own date");
  assert.notStrictEqual(r.afterPlus4.rec, r.afterPlus4Again.rec, "two taps, two moves");
  assert.deepStrictEqual(r.segBefore, { active: true, paused: false });
  assert.deepStrictEqual(r.segAfterPausedTap, { active: false, paused: true, recPaused: true });
});
