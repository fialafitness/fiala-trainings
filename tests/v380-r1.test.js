// v380's check round 1 (checks-v316/v380/findings-r1/R1.txt in the parent folder): the page under a conversation and the page left for another
// client's page are kept with each trip, by a token (bnOvers, `ovt`, `pot`; postMemo's `over`), never in one place for the whole app; a picture's
// width narrowed for one swipe goes back before the next; Goals' picture narrowed as About's; the page under a conversation keeps its scroll through
// a trip (`sy`). In headless Chrome (v380-r1-probe.mjs, each scene on a fresh page). Each check fails on the v380 build before round 1's fixes.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v380-r1-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;

test("R1-1: Jane's conversation over her card, a trip to Mia, Mia's own message over her History, the crumb back to Jane: Back names Jane's card, the swipe shows it and lands on it (it said History, showed Mia's History and landed on Jane's History)", () => {
  const r = ok(P(), "r1Crumb");
  assert.strictEqual(r.before, "post client/c2", "Mia's conversation over her History: " + JSON.stringify(r));
  assert.ok(r.tapped && r.conv.at === "post client/c1", "the crumb: Jane's conversation again: " + JSON.stringify(r));
  assert.strictEqual(r.conv.label, "Jane Smith", "its Back names the page under it, Jane's card: " + JSON.stringify(r));
  assert.ok(r.picture && r.picture.secs === "vClientCard" && r.picture.h1 === "Jane Smith", "the swipe shows Jane's card under the finger: " + JSON.stringify(r));
  assert.strictEqual(r.landed, "card client/c1", "and lands on it: " + JSON.stringify(r));
});

test("R1-1: the same trip with plain Back from Mia's conversation: Mia's History, Mia's page, then Jane's conversation (the swipe showing it and landing on it), her card, her page (it skipped both while the swipe showed the conversation)", () => {
  const r = ok(P(), "r1Back");
  assert.deepStrictEqual(r.steps.slice(0, 2), ["history client/c2", "client/c2"], "Mia's History, then her page: " + JSON.stringify(r));
  assert.ok(r.swipe.picture && r.swipe.picture.secs === "vPost", "the swipe from Mia's page shows Jane's conversation: " + JSON.stringify(r));
  assert.strictEqual(r.swipe.landed, "post client/c1", "and lands on it: " + JSON.stringify(r));
  assert.strictEqual(r.label, "Jane Smith", "its Back names her card: " + JSON.stringify(r));
  assert.deepStrictEqual(r.steps.slice(2), ["card client/c1", "client/c1"], "then her card, then her page: " + JSON.stringify(r));
});

test("R1-1: through the conversation's workout: its injuries note's Health & Safety, a second message of Jane's over it; Back, Back, then the swipe from her workout shows her first conversation and lands on it, then her card, then her page (it landed on her page)", () => {
  const r = ok(P(), "r1Workout");
  assert.strictEqual(r.before, "post training/t1", "the second conversation, over Health & Safety on her workout: " + JSON.stringify(r));
  assert.deepStrictEqual(r.steps.slice(0, 2), ["safety training/t1", "training/t1"], "Health & Safety, then the workout: " + JSON.stringify(r));
  assert.ok(r.swipe.picture && r.swipe.picture.secs === "vPost" && r.swipe.landed === "post client/c1", "the swipe from the workout: the first conversation under the finger, and there it lands: " + JSON.stringify(r));
  assert.strictEqual(r.label, "Jane Smith", "its Back names her card: " + JSON.stringify(r));
  assert.deepStrictEqual(r.steps.slice(2), ["card client/c1", "client/c1"], "then her card, then her page: " + JSON.stringify(r));
});

test("R1-2: two other clients' messages in a row (Jane's History, Mia's message, Mia's card or her page, Zoe's message): Back from Mia's page comes back to Jane's History, then her page (it went to her page)", () => {
  const r = ok(P(), "r2Chain");
  assert.deepStrictEqual(r.steps, ["cnotes client/c3", "client/c3", "card client/c2", "client/c2", "history client/c1", "client/c1"], "from Mia's card: " + JSON.stringify(r));
  assert.deepStrictEqual(r.plain, ["cnotes client/c3", "client/c3", "client/c2", "history client/c1", "client/c1"], "from Mia's page itself: " + JSON.stringify(r));
});

test("R1-3: a Mac window with a 15-point scroll bar: the card's picture narrowed for a swipe let go (the banner gone, 27 px: it would land with a bar) is back to its width for the next swipe (the banner back, 17 px: it lands with none) (it stayed 15 points narrow)", () => {
  const r = ok(P(), "r3Width");
  assert.strictEqual(r.bars0, 0, "the card fits the window at 17 px with the banner: " + JSON.stringify(r));
  assert.ok(r.card > 300 && r.first != null && r.first < r.card, "the first swipe's picture narrowed, as the page would land then: " + JSON.stringify(r));
  assert.strictEqual(r.page, "card", "the swipe landed on the card: " + JSON.stringify(r));
  assert.ok(r.second === r.card && r.landed === r.card, "the second swipe's picture as wide as the card lands: " + JSON.stringify(r));
});

test("R1-4: a Mac window with a 15-point scroll bar just taller than his card's Goals at 17 px, a message over Goals, 24 px on the conversation, the swipe back: Goals' rows under the finger where they land (29.6 points lower: the picture kept the width it was taken at)", () => {
  const r = ok(P(), "r4Goals");
  assert.ok(r.left.bars === 0 && r.conv === "post" && parseFloat(r.root) > 20, "Goals fits at 17 px, the conversation over it, the larger size reached the app: " + JSON.stringify(r));
  assert.ok(r.page === "goals" && r.landed.bars === 15, "Goals lands with its own bar: " + JSON.stringify(r));
  for (const k of ["intro", "week", "box", "boxEnd"]) assert.ok(r.mid && near(r.mid[k], r.landed[k]), k + " under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R1-5: the page under a conversation (Jane's card, her History) scrolled, a trip to Mia: back where it was after the conversation emptied meanwhile, and after a page of Mia's own with a scroll of its own on the way (it came back at its top)", () => {
  const r = ok(P(), "r5Scroll");
  for (const [k, page] of [["cardEmptied", "card"], ["historyEmptied", "history"], ["cardDetour", "card"]]) {
    const x = r[k];
    assert.ok(x && x.left.so === page && x.left.y > 50, k + ": read scrolled down: " + JSON.stringify(x));
    assert.ok(x.landed.so === page && x.landed.v === "client/c1", k + ": back on Jane's " + page + ": " + JSON.stringify(x));
    assert.strictEqual(x.landed.y, x.left.y, k + ": where it was: " + JSON.stringify(x));
  }
});
