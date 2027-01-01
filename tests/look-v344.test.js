// v344 (the owner's asks of 4 Dec 2026, his iPhone, live v343): "Maybe if the bubble should come from the top like Apple one? It wouldn't
// interfere with the plus button or glass bar", then "Yes build it from the top and client answering as coach ... sliding from the down up
// closes the bubble, clicking on it or sliding down on it opens up the bigger bubble". Its check rounds 6 and 7: a swipe up over the opened
// message's words closes it (WebKit cancelled the swipe over a scroll box with nothing to scroll: the words scroll only when they overflow,
// fitted again as their size changes, the keyboard going), and her answer on an exercise already holding 20 is kept as her draft, her sheet
// opening at its foot, where it says why. Until now no test measured where the banner sits, nor ran the words' fit (bnFit) or the swipe.
// Here headless Chrome runs the real page (look-v344-probe.mjs, made-up people) on a 402-point phone, the fingers real touches.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v344-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const near = (a, b, what) => assert.ok(typeof a === "number" && Math.abs(a - b) < 0.5, what + " (" + a + ", wanted " + b + ")");

test("v344: a message comes in at the top, as Apple's banner: right under the clock strip on an iPhone (4 from the top with no strip), 8 from each side, sliding in from above the screen", () => {
  assert.ok(!P.error, P.error);
  const pl = P.place; assert.ok(pl && !pl.error, pl && pl.error);
  assert.ok(pl.strip.shown && pl.strip.cur, "her note came in: the banner is up");
  near(pl.strip.box.y, 62, "its top at the foot of the clock strip's 62 points, never over the clock");
  near(pl.strip.box.x, 8, "8 from the left"); near(402 - pl.strip.box.r, 8, "8 from the right");
  assert.ok(pl.away.y < 0 && pl.away.b <= 4, "before it slides in it waits above the screen's top (" + JSON.stringify(pl.away) + "), so it comes down from there");
  near(pl.none.box.y, 4, "with no clock strip (a computer's window): 4 from the top");
});

test("v344 (check round 6, F4): a swipe up over an opened message's words closes it when they fit; a long message's words scroll under the same swipe and it stays open", () => {
  assert.ok(!P.error, P.error);
  const s = P.short; assert.ok(s && !s.error, s && s.error);
  assert.ok(s.before.open, "the short message opened");
  assert.deepStrictEqual([s.words.touch, s.words.overflow, s.words.scrolls], ["none", "hidden", false], "its words fit: they take the swipe (no scroll box of their own)");
  assert.deepStrictEqual(s.after, { cur: null, open: false, hidden: true }, "a swipe up over its words closed it");
  const l = P.long; assert.ok(l && !l.error, l && l.error);
  assert.deepStrictEqual([l.words.scrolls, l.words.overflow], [true, "auto"], "a 40-line message's words scroll");
  assert.ok(l.after.open && l.after.cur, "the same swipe over them leaves it open");
  assert.ok(l.wordsAfter.top > 0, "and scrolls its words (" + l.wordsAfter.top + ")");
});

test("v344 (check round 7): with the keyboard up a ten-line message scrolls in its smaller room; once the keyboard goes its words fit again and take the swipe up, which closes it", () => {
  assert.ok(!P.error, P.error);
  const r = P.refit; assert.ok(r && !r.error, r && r.error);
  assert.deepStrictEqual([r.open.touch, r.open.scrolls], ["none", false], "opened: ten lines fit, the words take the swipe");
  assert.deepStrictEqual([r.typing.touch, r.typing.scrolls], ["auto", true], "the keyboard up (22% of the screen for the words): they scroll");
  assert.deepStrictEqual([r.gone.touch, r.gone.overflow, r.gone.scrolls], ["none", "hidden", false], "the keyboard gone: they fit, and take the swipe again");
  assert.deepStrictEqual(r.after, { cur: null, open: false, hidden: true }, "a swipe up over them closed it");
});

test("v344 (check round 6, F1, and round 7): her answer from her banner on an exercise already holding 20 notes and videos is kept as her draft, and her sheet opens at its foot with the line that says why in sight", () => {
  assert.ok(!P.error, P.error);
  const f = P.full; assert.ok(f && !f.error, f && f.error);
  assert.ok(/^ans\//.test(String(f.cur)), "his answer came in as her banner (" + f.cur + ")");
  assert.strictEqual(f.placeholder, "Answer Michal", "her banner has the answer box");
  assert.strictEqual(f.posts, 20, "nothing past the 20 the server takes");
  assert.strictEqual(f.draft, "Will do, thanks!", "her words kept as that exercise's draft");
  assert.ok(f.sheet, "her sheet opened");
  assert.ok(f.scrollHeight > f.clientHeight + 100, "a long chat (" + f.scrollHeight + " in " + f.clientHeight + ")");
  assert.ok(Math.abs(f.scrollTop + f.clientHeight - f.scrollHeight) <= 1, "at its foot (scrolled " + f.scrollTop + " of " + (f.scrollHeight - f.clientHeight) + ")");
  assert.ok(/holds 20 notes, pictures and videos/.test(String(f.why)), "the line saying why: " + f.why);
  assert.ok(f.whyBox && f.whyBox.y >= f.body.y && f.whyBox.b <= f.body.b, "in sight (" + JSON.stringify(f.whyBox) + " in " + JSON.stringify(f.body) + ")");
});
