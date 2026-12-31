// revB (detail check of v334-v341, 4 Dec 2026): Back one step after the message banner's trips, and the banner's typed answer kept.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const step = (log, label) => (log.find((x) => x[0] === label) || [])[1] || {};
const B = run("revB-p2.mjs"), N = run("revB-p5.mjs"), M = run("revB-p7.mjs"), R = run("revB-p9.mjs"), QQ = run("revB-p8.mjs"), C = run("revB-p3.mjs");
test("F1: the banner's conversation over the Notes page (or a conversation opened from it): Back comes back to the Notes page, both views", () => {
  assert.strictEqual(step(B.sameOnNotes, "back1").key, "client/c1/////|cnotes|");
  assert.strictEqual(step(B.sameInConv, "back1").key, "client/c1/////|cnotes|");
  assert.strictEqual(step(C.herBannerOnNotes, "back1").key, "client/c1/////|cnotes|");
});
test("F2: another client's banner from Alex's Notes or About page (v377; Goals before): Back from Jane's page comes back to that page (the owner's rule of 30 Dec 2026: Jane's Notes page comes between the conversation and her page)", () => {
  for (const x of [B.otherOnNotes, B.otherOnGoals]) assert.deepStrictEqual([step(x, "back1").key, step(x, "back2").key], ["client/c2/////|cnotes|", "client/c2/////||"]);
  assert.strictEqual(step(B.otherOnNotes, "back3").key, "client/c1/////|cnotes|"); for (const k of ["back1", "back2", "back3"]) assert.ok(step(B.otherOnNotes, k).agree, k);
  assert.strictEqual(step(B.otherOnGoals, "back3").key, "client/c1/////|about|");   /* v377: Coaching's first tile opens About now */
});
test("F3: Jane's banner, then her exercise name: Back to the conversation, her Notes, her page, and then Alex's workout, the link back kept on the way", () => {
  assert.strictEqual(step(N.bannerName, "back1").crumb, "Alex · Legs");
  assert.deepStrictEqual([1, 2, 3, 4].map((k) => step(N.bannerName, "back" + k).key), ["client/c2/////|post|", "client/c2/////|cnotes|", "client/c2/////||", "training/w1/////||"]); assert.strictEqual(step(N.bannerName, "back4").tab, "workouts");
});
test("F5: a banner about another workout of the same client, then its name: Back, Back returns to the workout left (coach and client)", () => {
  assert.strictEqual(step(M.coachSameOtherWorkout, "back2").key, "training/w1/////||");
  assert.strictEqual(step(M.herOtherWorkout, "back2").key, "training/w1/////||");
});
test("F4: the banner's typed answer is that conversation's draft: kept on close and on a pull, back in the box, cleared once sent", () => {
  assert.deepStrictEqual(R.prefill, { text: "Typed then closed", sendOn: true });
  assert.deepStrictEqual(R.pulled, { shown: false, open: false, text: "" }); assert.strictEqual(R.reopened, "Typed then closed, and more");   /* round 2 R3: the pull closes it as the dim does, the words kept as the draft */
  assert.deepStrictEqual(R.sent.answers, ["Typed then closed, and more"]); assert.strictEqual(R.conv.pc, "");
  assert.strictEqual(R.prefill2, "Draft in the conversation");
});
test("F6: a new private note left through the banner's conversation icon is kept, as Back keeps it", () => {
  assert.ok(QQ.after.own.includes("Call her physio on Monday"));
});
test("the opened banner sizes its answer box as it opens (the iOS 27.2 simulator: it kept 24 px, its words cut off, until a key was typed)", async () => {
  const fs = await import("node:fs"); const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
  const body = src.slice(src.indexOf("  function bnExpand() {"), src.indexOf("  async function bnGo("));
  assert.ok(/b\.classList\.add\("open"\)[^\n]*\n\s*\{ const ta = \$\("mbText"\); ta\.style\.height = "auto"; ta\.style\.height = Math\.max\(24, ta\.scrollHeight/.test(body));
});
test("v350 (his pick, 5 Dec 2026: \"Keep the keyboard up\"): after Send the box keeps its focus, as Messages; with the keys up only the conversation scrolls, to the answer (the owner's iPhone, 4 Dec 2026: a scroll of the page slid the whole view, the bar off the top and the box in the middle); with none it scrolls at once", () => {
  assert.deepStrictEqual({ away: R.sendPhone.away, box: R.sendPhone.box, atOnce: R.sendPhone.atOnce > 0 }, { away: false, box: "", atOnce: true });
  assert.deepStrictEqual({ ...R.sendKeys, answers: R.sendKeys.answers.slice(-2) }, { own: true, away: false, box: "", pageScrolls: 0, threadEnd: true, noClick: true, answers: ["See you Monday", "And bring water"] });
});
test("v350 (his pick: \"swiping down on the keyboard hides it just like apples\"): a finger dragged down the conversation puts the keyboard away once it reaches the box, never before, never upward, never for a tap that rolls; the lift on the box does not bring it back", () => {
  assert.deepStrictEqual(R.dragKeys, { midway: true, reached: false, slop: true, onBox: false, back: false, upward: true });
});
