// v357 (auto-finish, the owner's ask of 6 Dec 2026: "sometimes my clients forget to click the last finish workout button"; his picks after the
// pictures in .claude/mockups/auto-finish/): on the real page (look-v357-probe.mjs, headless Chrome), Complete set records when each set was
// completed, in his Coach view and in her app; the app's own finish reads "Finished automatically" in his Coach view, a normal finish in his
// Client view and her app; her Undo stays 24 hours from the moment the app finished it, though the finish is dated at her last set.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v357-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + JSON.stringify(P[k]).slice(0, 400)); return P[k]; };

test("v357: Complete set records when the set was completed (loggedAt), in his Coach view and in her app (where her rule's time replaces it at the next sync); the exercise not tapped has none", () => {
  assert.deepStrictEqual(ok("coach"), { setsDone: 1, stamped: true, other: null, queued: false }, "his Coach view");
  assert.deepStrictEqual(ok("client"), { setsDone: 1, stamped: true, other: null, queued: true }, "her app: and queued for her rule");
});

test("v357: the app's own finish on the real page: \"Finished automatically\" with Undo in his Coach view; \"Finished\" in his Client view and her app, with her Undo though her last set was two days ago (v397: a workout with exercises left is finished at the second midnight after its last set)", () => {
  assert.deepStrictEqual(ok("autoCoach"), { by: "auto", at: true, line: "✓ Finished automatically", undo: true }, "his Coach view");
  assert.deepStrictEqual(ok("autoClientView"), { by: "auto", at: true, line: "✓ Finished", undo: true }, "his Client view: as she sees it");
  assert.deepStrictEqual(ok("autoHer"), { by: "auto", at: true, line: "✓ Finished", undo: true }, "her app: 24 hours of Undo from now");
});

test("v357 (the check round, F1): a box being typed in keeps its place and focus when the app finishes another workout (the page was drawn anew under the finger)", () => {
  assert.deepStrictEqual(ok("typingOther"), { other: "auto", focused: true, connected: true, value: "12" });
});

test("v357 (the check round, F4): the workout on screen waits while a box on it is typed in (the sync leaves the server's copy of it for later too); once the box is left, it finishes", () => {
  assert.deepStrictEqual(ok("typingSame"), { typing: null, after: "auto" });
});
