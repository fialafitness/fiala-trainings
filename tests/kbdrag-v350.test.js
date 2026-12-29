// v350 (the owner's pick of 5 Dec 2026, both views: "Keep the keyboard up .. swiping down on the keyboard hides it just like apples"): a finger
// dragged down a chat puts the keyboard away once it reaches the answer bar, in the note sheet's chat too. A pull of the sheet itself (v404, his
// "exactly like Apple on every card" of 28 Dec 2026) goes as Messages' New Message card (iOS 27.2, filmed). kb-drag.test.js drives the conversation page only. Here headless Chrome runs the real sheet (kbdrag-v350-probe.mjs, a
// made-up client) on a 402-point phone with CDP's own touches, the keyboard stood in for as the app reads it (the visual viewport 336 shorter).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "kbdrag-v350-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const scene = (k) => { assert.ok(!P.error, P.error); const s = P[k]; assert.ok(s && !s.error, k + ": " + (s && s.error)); assert.ok(!s.noBar, k + ": the chat has its send bar"); assert.ok(s.open.focus, k + ": (the setup) the box focused, the keyboard up"); return s; };

test("v350: in the note sheet's chat, a finger dragged down the conversation into the answer bar puts the keyboard away; stopped above the bar, the keyboard stays", () => {
  const a = scene("into"); assert.ok(a.open.room > 100, "a chat long enough to scroll");
  assert.deepStrictEqual(a.after, { focus: false, sheet: true, pulled: "" }, "into the bar: the box let go (the keyboard goes), the sheet stays up");
  const b = scene("above");
  assert.deepStrictEqual(b.after, { focus: true, sheet: true, pulled: "" }, "above the bar: the keyboard stays");
});

const followed = (s) => assert.ok(s.seen.some((x) => Number(x.pulled) >= 28), "the sheet followed the finger (" + s.seen.map((x) => x.pulled).join(", ") + ")");
test("v404: a pull of the sheet begun on the answer box puts the keyboard away as it begins, and it stays away when the sheet comes back, let go early or brought home under the finger (its lift had brought it up again)", () => {
  for (const k of ["pull", "home"]) { const s = scene(k); followed(s); const on = s.seen.filter((x) => Number(x.pulled) > 0); assert.ok(on.length > 3 && on.every((x) => !x.focus), k + ": gone from the pull's first step on, " + JSON.stringify(s.seen)); assert.deepStrictEqual(s.after, { focus: false, sheet: true, pulled: "" }, k + ": the sheet back in place, the keyboard away"); }
});

test("v404: a pull begun on the answer box with no keyboard up brings none", () => {
  const s = scene("none"); followed(s); assert.deepStrictEqual(s.seen.map((x) => x.focus), s.seen.map(() => false)); assert.deepStrictEqual(s.after, { focus: false, sheet: true, pulled: "" });
});

test("a pull of the sheet begun on the conversation moves the sheet with the keyboard kept up all the way, and let go short of closing, the sheet comes back with the keyboard still up", () => {
  const s = scene("words"); followed(s); assert.deepStrictEqual(s.seen.map((x) => x.focus), s.seen.map(() => true), "the keyboard up through the pull"); assert.deepStrictEqual(s.after, { focus: true, sheet: true, pulled: "" }, "let go: the sheet back in place, the keyboard still up");
});
