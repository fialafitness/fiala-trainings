// Round 5 (the conversation's Send on a phone, v343): the late scroll only on this conversation with no keyboard; her note under the keyboard read only once shown; a keyboard's Send back in the box.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const P = run("r5-probe.mjs"), M = run("r5-mac.mjs");
test("F1: Back right after Send: the Notes page keeps its place (no late scroll there); the box tapped again at once: no scroll under the keyboard", () => {
  assert.deepStrictEqual(P.A.timer, []); assert.strictEqual(P.A.page, "cnotes"); assert.deepStrictEqual(P.B.timer, []);
});
test("F2: her note arriving while he types stays unread until the keyboard goes, then is shown and read; Back without Send leaves it unread", () => {
  assert.deepStrictEqual(P.C.whileTyping, []); assert.deepStrictEqual(P.C.unreadNow, ["post/w1/r1/pz000000001"]);
  assert.strictEqual(P.C.afterKbGone.length, 1); assert.strictEqual(P.C.afterKbGone[0].page, "post"); assert.deepStrictEqual(P.C.unreadAfter, []);
  assert.deepStrictEqual(P.E.unread, ["post/w1/r1/pz000000002"]); assert.deepStrictEqual(P.E.scrolls.filter((x) => x.y > 0), []);
});
test("F3: an iPad keyboard's Send (Tab to the arrow, Space): back in the box", () => { assert.strictEqual(P.D.focus, "box"); assert.deepStrictEqual(P.D.answers, ["Keys only"]); });
test("the owner's Send on a phone unchanged: keyboard away, then one scroll; a second answer the same", () => {
  assert.strictEqual(P.G.first.atOnce, 0); assert.strictEqual(P.G.first.later.length, 1); assert.strictEqual(P.G.first.focus, "other"); assert.deepStrictEqual(P.G.second.answers, ["One", "Two"]);
});
test("a Mac unchanged: Return and the arrow keep typing and follow at once; her note while typing shown and read", () => {
  assert.strictEqual(M.ret.focus, "box"); assert.ok(M.ret.atOnce.length >= 1); assert.strictEqual(M.arrow.focus, "box"); assert.ok(M.her.scrolls.length >= 1); assert.deepStrictEqual(M.her.unread, []);
});
