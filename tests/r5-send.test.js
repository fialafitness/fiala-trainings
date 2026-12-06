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
test("v351 (his ask, 5 Dec 2026: \"if a client edits an old note while you're reading further up the conversation, the page jumps to the bottom ... fix that\"): an edit that adds nothing leaves the page where he reads; a new note still brings it to the newest", () => {
  assert.strictEqual(P.I.had, true); assert.deepStrictEqual(P.I.edited, []); assert.ok(P.I.added.length >= 1);
});
test("check round 27 F1: a note waiting under the keyboard (no own scroll yet) stays unread through a later change that adds nothing, and is shown and read once the keys go", () => {
  assert.strictEqual(P.J.own, false); assert.deepStrictEqual(P.J.unreadNew, ["post/w1/r1/pz000000005"]); assert.deepStrictEqual(P.J.unreadAfterEdit, ["post/w1/r1/pz000000005"]); assert.deepStrictEqual(P.J.whileTyping, []);
  assert.strictEqual(P.J.afterKbGone.length, 1); assert.deepStrictEqual(P.J.unreadAfter, []);
});
