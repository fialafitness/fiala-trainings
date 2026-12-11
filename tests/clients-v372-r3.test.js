// v372, check round 3 (the Clients page redesign): the third reviewer's findings, fixed. C-1 a question that comes up while the empty search has the
// focus keeps the hidden bar out of reach (the search makes the bar inside the header inert, never the header a question takes and gives back); C-2 /
// C-6 Today's row stays fitted through a search, and in the fresh picture of the home; C-3 a wide window keeps room for a circle's keyboard ring; C-4
// the fresh picture keeps where the row was scrolled; C-5 "No Results" stays above the field with the keys up at every Text Size.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "clients-v372-r3-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const M = JSON.parse(execFileSync(process.execPath, [path.join(here, "clients-v372-r3-mac-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());

test("v372 (check round 3, C-1): a question that comes up while the empty search has the focus: Tab stays in the question, never the hidden bar; after it the bar is as the search is", () => {
  assert.deepStrictEqual(M.errors, []);
  assert.deepStrictEqual(M.searching, { on: true, a: "cSearchIn" });
  assert.deepStrictEqual([M.ask.up, M.ask.headerInert], [true, true], "the question holds the header behind it");
  assert.ok(M.tabs.every((t) => t !== "barMore" && t !== "barInbox") && !M.anyInBar, "Tab: " + M.tabs.join(", "));
  assert.strictEqual(M.after.ans, false, "Escape: the question answered no");
  assert.strictEqual(M.after.headerInert, false, "the header given back");
  assert.strictEqual(M.after.barInert, M.after.on, "the bar out of reach only while the search is on (the field had the focus back)");
});

test("v372 (check round 3, C-2, C-4, C-6): Today's row stays fitted through a search; the fresh picture of the home keeps where the row was scrolled, fitted, as the page lands", () => {
  assert.deepStrictEqual(P.errors, []);
  assert.ok(P.fitted.peek >= 12, "fitted: part of the 6th circle in sight (" + P.fitted.peek + ")");
  assert.deepStrictEqual(P.afterSearch, P.fitted, "a letter typed and taken out, a redraw and a resize while searching, then the search ends: as fitted");
  assert.strictEqual(P.onClient, "client");
  assert.deepStrictEqual([P.fresh.x, P.fresh.gap, P.fresh.mark], [P.liveX, P.liveGap, String(P.liveX)], "the fresh picture: the row where it was, with the page's gap");
  assert.deepStrictEqual(P.landed, { x: P.liveX, gap: P.liveGap }, "and the page lands the same");
  assert.deepStrictEqual([P.refilled, P.nextAccount], [0, 0], "(check round 4, D-1) a row that emptied and filled again, and the next account's after a sign-out, start at the first circle");
  assert.deepStrictEqual([P.f3swap, P.f3keep, P.f3day, P.f3order, P.f3orderKeep], [0, 200, 0, 0, 200], "(check round 5, F-3) a row whose clients all changed in one drawing, the next day's, and one changed during Reorder start at the first circle; one client gone and one new, or Reorder and Done, keep the place");
  assert.deepStrictEqual([P.f2end, P.f2next, P.f2keep, P.f2keepNext], [0, 0, 200, 200], "(check round 5, F-2) the search gives the row back where the app keeps it, so the next drawing never jumps it");
  assert.deepStrictEqual([P.f1view, P.f1stored, P.f1fresh, P.f1landed], ["client", null, "0", 0], "(check round 5, F-1) after a sign-in page no picture of the earlier session is kept: the swipe back draws the home fresh, at the place it lands");
});

test("v372 (check round 3, C-5): with the keys up, \"No Results\" sits in the room above the field at Text Size 16, 21 and 24 (a long query, an SE-sized phone)", () => {
  for (const [root, r] of Object.entries(P.nores)) {
    assert.deepStrictEqual([r.root, r.shown, r.kb], [+root, true, true], "the setup at " + root);
    assert.ok(r.lineEnd <= r.fieldTop - 4 && r.titleTop >= 0, root + ": its last line ends above the field (" + r.lineEnd + " < " + r.fieldTop + "), its title on screen (" + r.titleTop + ")");
  }
});

test("v372 (check round 3, C-3): a wide window: Today's row keeps 4 points either side of the page's column, room for a circle's keyboard ring", () => {
  assert.deepStrictEqual(M.wide, { padL: "4px", left: -4, right: 4 });
});
