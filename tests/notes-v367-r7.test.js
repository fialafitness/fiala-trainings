// v367's check round 7 (the parent folder's checks-v316/v367/findings-r7/R7.txt), each fixed and checked here: a tap on a long link note's words after
// a redraw keeps the page where it is (R7-1), the swipe back between two clients' pages slides the foot button's own look with each (R7-2), a sync's
// redraw keeps words selected on a link note and the keyboard's place on its link (R7-3). In headless Chrome (notes-v367-r7-probe.mjs, a 402-point
// phone). Each check fails on round 7's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "notes-v367-r7-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R7-1: a long note with a link, drawn again by a sync, read scrolled down: a tap on a word writes there and the page stays where it was", () => {
  const r = ok(P(), "tapScrolled");
  assert.ok(r.before > 100, "scrolled down: " + r.before); assert.strictEqual(r.after, r.before, "the page stayed");
  assert.ok(r.at >= r.start && r.at <= r.end, "the caret in Line 30: " + JSON.stringify(r));
});

test("R7-2: the swipe back from another client's page (Coaching, the note glyph) to her Workouts tab brings in her own + with her page", () => {
  const r = ok(P(), "dockGlyph");
  assert.deepStrictEqual(r.onMia, { view: "c2", note: true });
  assert.deepStrictEqual(r.drag, ["plus"], "her page's picture brings its + in");
  assert.deepStrictEqual(r.landed, { view: "c1", tab: "workouts", note: false });
});

test("R7-3: words selected on a link note, and the keyboard's place on its link, stay through a sync's redraw; words changed by the sync show", () => {
  const r = ok(P(), "keepThroughSync");
  assert.deepStrictEqual(r.sel, { before: "Line 3 of", after: "Line 3 of", view: true });
  assert.deepStrictEqual(r.link, { before: true, after: true });
  assert.strictEqual(r.changed, true);
});
