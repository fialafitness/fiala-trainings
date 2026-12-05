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
test("F2: her note arriving while he types, the keys up: shown at once in the conversation's own scroll and read (v347), the page never scrolled; Back without Send scrolls nothing; keys up but not measured yet: unread until the keyboard goes, then shown and read", () => {
  assert.strictEqual(P.C.own, true); assert.deepStrictEqual(P.C.whileTyping, []); assert.strictEqual(P.C.atEnd, true); assert.deepStrictEqual(P.C.unreadNow, []); assert.strictEqual(P.C.draft, "Half typ");
  assert.deepStrictEqual(P.E.unread, []); assert.deepStrictEqual(P.E.scrolls.filter((x) => x.y > 0), []);
  assert.deepStrictEqual(P.H.whileTyping, []); assert.deepStrictEqual(P.H.unreadNow, ["post/w1/r1/pz000000003"]);
  assert.strictEqual(P.H.afterKbGone.length, 1); assert.strictEqual(P.H.afterKbGone[0].page, "post"); assert.deepStrictEqual(P.H.unreadAfter, []);
});
test("F3: an iPad keyboard's Send (Tab to the arrow, Space): back in the box", () => { assert.strictEqual(P.D.focus, "box"); assert.deepStrictEqual(P.D.answers, ["Keys only"]); });
test("v350 (his pick, 5 Dec 2026: \"Keep the keyboard up\"): the owner's Send on a phone, the keys up: the keyboard stays for the next line and the page never scrolls (the conversation's own scroll shows the answer); a second answer the same", () => {
  assert.deepStrictEqual(P.G.first, { atOnce: 0, later: [], focus: "box" }); assert.deepStrictEqual(P.G.second, { scrolls: [], answers: ["One", "Two"], focus: "box" });
});
test("a Mac unchanged: Return and the arrow keep typing and follow at once; her note while typing shown and read", () => {
  assert.strictEqual(M.ret.focus, "box"); assert.ok(M.ret.atOnce.length >= 1); assert.strictEqual(M.arrow.focus, "box"); assert.ok(M.her.scrolls.length >= 1); assert.deepStrictEqual(M.her.unread, []);
});
