// v338 (his ask, 4 Dec 2026, with a picture of the client's "Note to your coach": "if I slide down on this card I want it to close .. we
// already have it build in workout preview so I need consistency .. every time you build a card like this .. it needs to close With slide
// down just like apples"): every sheet that comes up from the foot closes with a slide down, by the preview's measured rule and spring
// (preview-swipe.test.js holds the 26 releases measured on Calendar's sheet). Closing does what a tap on its dim does. The fingers play in
// their own process (sheet-pull-probe.mjs).
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8"), src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "sheet-pull-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
const HOME = { open: true, transform: "", dim: "" }, GONE = { open: false, transform: "", dim: "" };
const SPRING = /^transform 4\d\dms cubic-bezier\(/;

test("every sheet in the page closes with a slide down: the preview by its own pull, the rest by the shared one (a new sheet must be added here, his rule: every time)", () => {
  const ids = [...html.matchAll(/<div class="sheet-bg(?: mid)?" id="([A-Za-z]+)"/g)].map((m) => m[1]).sort();
  const STATIC = ["awSheet", "datePick", "earlySheet", "goalSheet", "inboxSheet", "ncSheet", "pkSheet", "postSheet", "skipSheet"], QUESTIONS = ["altSheet", "askSheet", "noteSheet", "pickSheet", "repSheet", "textSheet"];
  assert.deepStrictEqual(ids, [...STATIC, ...QUESTIONS, "pvSheet"].sort(), "a sheet not listed here: give it its line in pullCloses (what a tap on its dim does), then list it");
  assert.deepStrictEqual([...r.ids].sort(), STATIC, "the sheets always in the page");
  for (const id of QUESTIONS) assert.ok(new RegExp('const bg = \\$\\("' + id + '"\\)').test(src), id + " opens in a function of its own");
  assert.strictEqual(src.split("pullCloses.set(bg, ").length - 1, QUESTIONS.length + 1, "each question, and the health question's sheet, adds its line as it opens");
  assert.strictEqual(src.split("pullCloses.delete(bg)").length - 1, QUESTIONS.length + 1, "and takes it off as it closes");
});

test("a pull: nothing refused in its first 10 points (a tap that rolls a point stays a tap), then the sheet follows the finger and the dim lightens with the share pulled away; a finger that rolls up first on a part with nothing to scroll still pulls", () => {
  assert.deepStrictEqual(r.follow, { first: { prevented: false, ...HOME }, second: { prevented: true, open: true, transform: "translate3d(0,20px,0)", dim: "rgba(0,0,0,0.4350)" }, home: HOME });
  assert.deepStrictEqual(r.tap, { prevented: false, ...HOME });
  assert.deepStrictEqual([r.rollUp.up, r.rollUp.prevented.every(Boolean), r.rollUp.during.transform], [false, true, "translate3d(0,90px,0)"]);
});

test("let go: the preview's rule and spring: short of half and slow, back (the dim back to full, then left to the page); past half, closed as a tap on its dim closes it; a fast flick past a quarter closes; a touch too quick, or taken by iOS, comes back", () => {
  assert.deepStrictEqual([r.slowBack.after.transform, r.slowBack.after.dim, r.slowBack.settled], ["", "rgba(0,0,0,0.45)", HOME]);
  assert.match(r.slowBack.after.transition, SPRING); assert.strictEqual(r.slowBack.after.dimTransition.replace("background-color", "transform"), r.slowBack.after.transition);
  assert.deepStrictEqual([r.slowClose.after.transform, r.slowClose.after.dim, r.slowClose.settled], ["translate3d(0,630px,0)", "rgba(0,0,0,0)", GONE], "down past its foot (600 + 30), then closed and its styles cleared for the next time");
  assert.deepStrictEqual([r.flickFast.during.transform, r.flickFast.settled], ["translate3d(0,140px,0)", GONE]);
  assert.deepStrictEqual([r.flickQuick.during.transform, r.flickQuick.settled], ["translate3d(0,70px,0)", HOME]);
  assert.deepStrictEqual([r.cancelled.after.transform, r.cancelled.settled], ["", HOME]);
});

test("sideways is nobody's; a list on the sheet that is scrolled, or only just settled at its top (iOS needs 100 ms), scrolls; at its top and still it pulls the sheet, never refused (iOS's own scroll is never stopped); rolled up first it scrolls; on the way back up, iOS scrolling it sends the sheet home", () => {
  assert.deepStrictEqual(r.sideways, { prevented: false, ...HOME });
  assert.deepStrictEqual(r.listScrolled, { ...HOME, moved: true });
  assert.deepStrictEqual(r.listJustSettled, { settled: true, ...HOME });
  assert.deepStrictEqual(r.listAtOnce, HOME);
  assert.deepStrictEqual([r.listAtTop.prevented.some(Boolean), r.listAtTop.during.transform, r.listAtTop.settled], [false, "translate3d(0,330px,0)", GONE]);
  assert.deepStrictEqual(r.listUp, { prevented: false, ...HOME });
  assert.deepStrictEqual([r.listTook.mid.transform, r.listTook.back.transform, r.listTook.settled], ["translate3d(0,190px,0)", "", HOME]);
});

test("two fingers pull it as one (one lifting, the other carries on from where it is); a sheet closed under the finger is let go; the preview keeps its own pull", () => {
  assert.deepStrictEqual([r.twoFingers.two.transform, r.twoFingers.one.transform, r.twoFingers.settled], ["translate3d(0,190px,0)", "translate3d(0,310px,0)", GONE]);
  assert.deepStrictEqual(r.closedUnder, { ...GONE, after: GONE });
  assert.deepStrictEqual(r.preview, HOME, "not moved by the shared pull (preview-swipe.test.js plays its own)");
});

test("a sheet that asks for a name closes as its dim closes it: askFirst answers no, the instructions' text sheet keeps what was there; each takes its line off as it closes; a question in the middle of the screen (29 Dec 2026, as Apple's alert) is no sheet and takes no pull", () => {
  assert.deepStrictEqual(r.question, { during: true, settled: GONE, answer: false, afterIds: false });
  assert.deepStrictEqual(r.text, { settled: GONE, answer: "undefined", afterIds: false });
  assert.deepStrictEqual(r.mid, { mid: true, listed: false, during: HOME, answer: "open", then: false, next: false });
});

test("the page: a part of a sheet that scrolls does not bounce at its top until it scrolls (then .sh-moved), the sheets keep their layer, the question in the middle of the screen is left out; the release is 338", () => {
  assert.ok(html.includes("\n  .sheet-bg:not(#pvSheet) .sheet, .sheet-bg:not(#pvSheet) .sheet *, .hq-ask .hq-sheet * { overscroll-behavior-y: none; }"));
  assert.ok(html.includes("\n  .sheet-bg:not(#pvSheet) .sh-moved, .hq-ask .hq-sheet .sh-moved { overscroll-behavior-y: contain; }"));
  assert.ok(html.includes("\n  .sheet-bg:not(#pvSheet):not(.mid) > .sheet, .hq-ask > .hq-sheet { will-change: transform; }"));
  assert.ok(src.includes('bg.id !== "pvSheet" && !cardMid(bg)'));
  assert.ok(html.includes('import("./app/main.js?v=419")'));
});

test("v347 (his ask, 5 Dec 2026, with Apple's Messages beside the app: \"our keyboard lifts the whole card up and in apples messages it only moves the conversation ... in the coaching view ... the keyboard appears in the middle of the conversation\"): the bar rides the keyboard's own spring (measured on the iOS 27.2 simulator: response 0.305 s, damping 0.95), the sheet's top never moves, the conversation page scrolls on its own while the keys are up; iOS's top blur is read away when overlays go (never under the banner)", () => {
  assert.ok(src.includes("const KB_RES = 0.305, KB_DAMP = 0.95, KB_LEAD = 0.035;"), "the keyboard's spring, as measured, and the resize's late start");
  assert.ok(/function psLift\(\) \{[\s\S]{0,2600}const to = up \? kb \+ 8 : base;[\s\S]{0,1400}sh\.style\.paddingBottom = Math\.round\(from \+ \(to - from\) \* p\) \+ "px"/.test(src), "the sheet: only its padding under the bar changes, frame by frame (its height and place stay: the top never moves)");
  assert.ok(html.includes("\n  #vPost .thread.kb-own { position: fixed;") && src.includes('th.classList.add("kb-own");') && src.includes('th.classList.remove("kb-own");'), "the conversation page: its own scroll while the keys are up, and back to the page's after");
  assert.ok(src.includes('const toNewest = () => { if (pk) { pcOwn($("postThread").scrollHeight); pk.pin = true; pk.pa = performance.now(); return; }') && src.includes('const pcOwn = (v) => { const th = $("postThread"); th.scrollTop = v; pcWrote = th.scrollTop; };'), "the newest in sight scrolls that own scroll, never the page (iOS slides the whole view at any scroll of the page while its keyboard is up)");
  assert.ok(src.includes('const twice = () => { const bn = document.getElementById("msgBanner"); if (bn && !bn.hidden) return; edgePair(); };') && src.includes('const edgePair = () => { const now = performance.now(); if (now - edgePairAt < 34) return; edgePairAt = now; nudgeEdge(); raf2(nudgeEdge); };') && /mo\.observe\(document\.body, \{ childList: true \}\)/.test(src), "the strip read again when an overlay goes, never while the banner lies on its line");
  assert.ok(html.includes('import("./app/main.js?v=419")'));
});
