// v368 (the owner's iPhone, 10 Dec 2026, a screenshot mid-swipe: "on swiping back for a second the animation of the top buttons is not smooth as it's
// changing from" ✓ "to select"; and "Yes fix" for v367's check round 8, R8-1). The swipe back from a note's own page to Notes: Messages stood still in
// its old place while Select came in over it, then jumped as the page landed; now a button in another place goes and comes with the bar's others (UIKit's
// cross-fade), and one in the same place still stays put. A long note's box grows again when the phone turns upright. In headless Chrome
// (notes-v368-probe.mjs, a 402-point phone). Each check fails on v367.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "notes-v368-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("the swipe back from a note's page to Notes: as the finger lets go, Messages and ✓ fade out where they are while Messages and Select fade in where Notes has them; nothing stands still in the wrong place, nothing jumps as the page lands", () => {
  const r = ok(P(), "noteToNotes"), on = r.onNote[0], live = r.fade.find((b) => b.live), inc = r.fade.find((b) => !b.live && b.msg && b.msg.vis === "visible");
  assert.ok(on.msg && on.done, "the note's page: Messages beside ✓ " + JSON.stringify(on));
  assert.ok(live.msg.anim >= 1 && live.msg.op < 1, "the note page's Messages fades out with ✓: " + JSON.stringify(live.msg));
  assert.ok(live.done.anim >= 1 && live.done.op < 1, "✓ fades out: " + JSON.stringify(live.done));
  assert.ok(inc && inc.msg.anim >= 1 && inc.sel && inc.sel.vis === "visible", "Messages and Select fade in with Notes: " + JSON.stringify(r.fade));
  assert.ok(Math.abs(inc.msg.x - on.msg.x) > 20, "Messages comes in at Notes' place, beside Select (" + inc.msg.x + "), not the note page's (" + on.msg.x + ")");
  const land = r.landed.find((b) => b.live);
  assert.strictEqual(r.page, "cnotes"); assert.ok(Math.abs(land.msg.x - inc.msg.x) <= 3, "it lands where it came in: " + JSON.stringify([land.msg, inc.msg]));
});

test("a swipe back whose buttons keep their places (a workout to its client's page) still keeps them still: Back and Messages never fade", () => {
  const r = ok(P(), "workoutToClient"), live = r.fade.find((b) => b.live);
  assert.strictEqual(r.view, "client");
  assert.deepStrictEqual([live.back.anim, live.back.op, live.msg.anim, live.msg.op], [0, 1, 0, 1], JSON.stringify(live));
});

test("v367's check round 8, R8-1: a long note open while the phone turns from sideways to upright grows its box to its words (its last lines were hidden inside it)", () => {
  const r = ok(P(), "resize");
  assert.ok(r.wide.h >= r.wide.full - 2, "sideways: whole " + JSON.stringify(r.wide));
  assert.ok(r.upright.full > r.wide.full, "upright the words need more room: " + JSON.stringify(r));
  assert.ok(r.upright.h >= r.upright.full - 2, "upright: whole " + JSON.stringify(r.upright));
});
