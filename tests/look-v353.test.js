// v353 (the owner's asks of 5 Dec 2026): "Ok show in both ... also in the chat, let me delete individual notes", and after the picture
// Sheet-top-padding.jpg the note sheet's buttons "almost cut of ... Add slightly more padding so the buttons look centered" ("The passing looks good").
// sheet-top.test.js pins the CSS rules as text; the touch and hold's 0.45 s timer never ran in a test (hold-menu-probe fires contextmenu). Here headless
// Chrome runs the real sheet (look-v353-probe.mjs, made-up people) on a 402-point phone, the holds as CDP's own touches.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v353-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const scene = (k) => { assert.ok(!P.error, P.error); const s = P[k]; assert.ok(s && !s.error, k + ": " + (s && s.error)); return s; };
const near = (a, b, what) => assert.ok(typeof a === "number" && Math.abs(a - b) < 0.5, what + " (" + a + ", wanted " + b + ")");

test("v353: with no With | Only you switch (her sheet, his gym's, each with a note in it) the note sheet's chat starts 16 under the X and the top-right button, its first card at rest where it was (18 under them); his exercise sheet with the switch is as before", () => {
  for (const k of ["her", "hisGym"]) {
    const s = scene("top_" + k); assert.ok(!s.noGym, k + ": the gym");
    assert.strictEqual(s.seg, null, k + ": no switch");
    near(s.go.b, s.x.b, k + ": the X and the top-right button on one line");
    near(s.body.y - s.x.b, 16, k + ": 16 under the buttons");
    near(s.card.y - s.x.b, 18, k + ": the first card where it was, 18 under the buttons");
  }
  const h = scene("top_his"); assert.ok(h.seg, "his exercise sheet: the With | Only you switch");
  near(h.seg.y - h.x.b, 12, "the switch 12 under the buttons, as before"); near(h.body.y - h.seg.b, 4, "the chat 4 under the switch, as before"); near(h.card.y - h.x.b, 70, "its first card where it was");
});

test("v353 (and v346; v363: its menu): a touch and hold on a chat's bubble brings its menu after 0.45 s, never at 0.3 s nor for a finger that moves; Delete in it asks; on his side her notes too (gone for both), in her app his notes only to copy", () => {
  const h = scene("holds_his");
  assert.deepStrictEqual(h.bubbles, ["Jane: Felt my lower  (hold)", "You: Brace first. (hold)"], "his chat: her note and his answer, both held");
  const MENU = { up: true, rows: ["Copy", "Delete"] };
  assert.deepStrictEqual(h.hers, { at300: false, at650: MENU }, "his hold on her note: nothing at 0.3 s, its menu by 0.65 s: Copy, Delete");
  assert.deepStrictEqual([h.hersMoved.at300, h.hersMoved.at650.up], [false, false], "a finger that moved 20 points (a scroll): no menu");
  assert.deepStrictEqual(h.mine, { at300: false, at650: MENU }, "his hold on his own answer: the same menu");
  assert.deepStrictEqual(h.asked, { up: true, title: "Delete this note?", text: "It\u2019s deleted for you and Jane. It can\u2019t be brought back." }, "Delete in the menu asks first, as before");
  assert.deepStrictEqual(h.del, { posts: [], chat: ["You: Brace first."] }, "Delete: her note gone for both, his answer left");
  const s = scene("holds_her");
  assert.deepStrictEqual(s.bubbles, ["You: Felt my lower b (hold)", "Michal: Brace first. (hold)"], "her chat: both held (his answer for Copy)");
  assert.deepStrictEqual(s.mine, { at300: false, at650: MENU }, "her hold on her own note: Copy, Delete");
  assert.deepStrictEqual(s.his.at650, { up: true, rows: ["Copy"] }, "her hold on his answer: Copy only (she can't delete his)");
});
