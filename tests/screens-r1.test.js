// v337 check round 1, the screens lens: what each fix put in the page and the code. Each was seen working in a headless Chrome (the round's probes p3-p11):
// S5 her Delete in "Note to your coach" came up under her sheet with the sheet's question made inert, and every tap landed on nothing (she could not delete what she sent);
// S2 Select dropped the app's steps from the browser's history, so the browser's Back left the app; S3 a post's page showed her video as a small tile (its rules had gone);
// S1 the count ran under the trash on a 320-point phone or with larger text; S4 a white check on dark mode's pale green; S6 VoiceOver's name for her own old note;
// S8 after her Delete or the too-long message the keyboard's and VoiceOver's place fell back to the top of the page.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8"), src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");

test("S5: a question asked from her post sheet comes up over it and takes taps (the sheet's own questions stay out of the sheet's inert list)", () => {
  assert.ok(html.includes("\n  #askSheet { z-index: 61; }"), "the question above every other sheet (both are .sheet-bg at 60)");
  assert.ok(html.indexOf('id="askSheet"') < html.indexOf('id="postSheet"'), "(why: the question comes first in the page, so at an equal z-index the post sheet would cover it)");
  assert.ok(src.includes('behind: [...document.body.children].filter((el) => el !== $("postSheet") && el !== $("vPlayer") && el !== $("whenBg") && el !== $("ctxDim") && el !== $("ctxLift") && !el.inert && !(el.hidden && el.classList.contains("sheet-bg")))'), "openPosts never makes a hidden sheet inert, as openPreview does not, nor the full-screen player her videos play in (check round 2, R2S-3), nor the menu layer its chat's + opens (v346), nor the touch and hold's dim and lifted copy (v363: a message held in its chat lifts over the sheet)");
});

test("S2: Select keeps the app's steps in the browser's history (Back ends Select and stays in the app)", () => {
  assert.ok(src.includes("if (!canBack() && !pickOn() && nav.depth > 0) { const n = nav.depth; nav.depth = 0; histQuiet(n); }"));
});

test("S3: a post's page shows her video (v339: as a picture in its conversation), and the after-7-days box the same size", () => {
  assert.ok(html.includes("\n  .vthumb.conv { width: 62%; max-width: 280px; height: auto; aspect-ratio: 3 / 4; border-radius: 19px; }") && html.includes("\n  .vgone.conv { width: auto; max-width: 76%;"), "the conversation's video picture, and its after-7-days line");
  assert.ok(!/\.vthumb\.wide|\.vgone\.wide/.test(html), "(v356, the test audit: nothing has drawn S3's full-width rules since v338, and they went)");
  assert.ok(src.includes('const v = vThumb(vf, vp, "conv " + side)') && src.includes('g.className = "vgone conv " + side'), "(v339: the post's page became its exercise's conversation, the video a picture in it, as Messages)");
});

test("S1: Select's count never runs under the trash: a spacer that gives way first, the count cut short with an ellipsis", () => {
  assert.ok(html.includes("\n  #selFoot { justify-content: space-between; }"));
  assert.ok(html.includes('\n  #selFoot::before { content: ""; flex: 0 1000 56px; min-width: 0; }'));
  assert.ok(html.includes("\n  #selFoot .sel-count span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }"));
  assert.ok(!html.includes("#selFoot .sel-trash { position: absolute"), "the trash is in the row, no longer laid over it");
});

test("S4: the green check's ink is the done ink (dark on dark mode's pale green), in Unread (the card link's check went in v346)", () => {
  assert.ok(html.includes("\n  .ur-ic.done i { background: var(--done); color: var(--done-ink); }"));
  assert.ok(!html.includes(".add-note .ok") && !html.includes("i.ok svg"), "(v356, the test audit: nothing has drawn the card link's sent check since v346, and its rules went)");
  assert.ok(/--done-ink:/.test(html), "(the variable exists)");
});

test("S6 and S8: VoiceOver's name for her own old note, and the place kept in her sheet after a Delete or the too-long message", () => {
  assert.ok(src.includes('cc.unread ? "See Note, new from your coach" : cc.has ? "See Note" : "Note or Video for your coach"'), "v346: her card's button names the chat and whether something in it is new");
  assert.strictEqual(src.split("psRefocus();").length - 1, 9, "both Deletes, the too-long message and the can't-use one, and his Delete in his sheet (v338 round 2, ALL-8; v367: his rows' Delete, ownRowsEl, and his video on its way, ownUpRow, round 1's R1-4; v421: the last note's More, which goes once pressed, lastEls)");   // v337 check round 2 (R2S-1)
  assert.ok(src.includes('if (ps && !sh.hidden && !sh.contains(document.activeElement)) $("psX").focus({ preventScroll: true });'));
});

// Check round 2 (R2S-2): v337 gave every askFirst question an extra Tab stop on its own box (tabIndex = "" is tabindex="0"). Only Select's small pop-up over its trash took the focus on its box; that one is
// the card in the middle too since his ask of 29 Dec 2026, so none does: Cancel has the place, and Return deletes nothing.
test("R2S-2: no question gets a Tab stop on its box: Cancel takes the place, never the red button", () => {
  const at = src.indexOf("function askFirst("), ask = src.slice(at, src.indexOf("\n  const askName = ", at)); assert.ok(at > 0 && ask.length > 2000 && ask.length < 16000, "found: " + ask.length);
  assert.ok(!/tabindex/i.test(ask)); assert.ok(ask.includes("else n.focus({ preventScroll: true, focusVisible: keysLast });") && !/\by\.focus\(/.test(ask));
});
