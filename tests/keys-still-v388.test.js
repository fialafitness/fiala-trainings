// v388 (the owner's report of 21 Dec 2026, a screenshot of his iPhone, the note sheet with the keyboard up: "when I add a note the keyboard pushes
// the card up ... make sure that doesnt happen and it works just like on iphone"; and "look at how everything in this app is built and make sure
// everything is consistand"). Measured in the home-screen app on the iOS 27.2 simulator (iPhone 17), a tap on a sheet's box slid the whole screen
// up (the visual viewport's offsetTop) on v387: the note sheet's box 49 points (its ✕ and ✓ under the clock, his screenshot), New folder's name
// 380, Add instructions 332, a package's Price 176; v388: 0 for each, the sheet where it was, the keyboard under it. A long note ran on under the
// keys (its list had no room to scroll); v388 scrolls the list under the sheet's see-through top, the line typed just above the keys.
// The real page in headless Chrome (keys-still-v388-probe.mjs), real touches; Chrome slides nothing, so the probe reads what the app does with the
// touch (cancelled, the focus put in the box with preventScroll), and plays the keys with a stand-in visual viewport 416 tall.
// On v387 the note sheet's, the question's, the instructions', the package's and the long note's cases fail; the chat's and New Client's (their
// own touchend since v350 and v372) and a page's box pass on both.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let P = null;
const probe = () => P || (P = JSON.parse(execFileSync(process.execPath, [path.join(here, "keys-still-v388-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop()));
const still = (r, id, what, words = false) => {                       // (the note's box is "psText" since v421, its caption being its label; "ps-text", its class, until then)
  assert.ok(r && r.end, what + ": the tap reached the page");
  assert.strictEqual(r.end.prevented, true, what + ": the touch is the app's (cancelled, so WebKit slides nothing; v387: iOS's own focus, which slid the sheet)");
  assert.deepStrictEqual(r.focus, { id, preventScroll: true }, what + ": the focus put in the box with no scroll");
  assert.strictEqual(r.active, id, what + ": the box has the focus (the keys come with it)");
  if (!words) assert.strictEqual(r.caretAtEnd, true, what + ": the cursor in the box (empty, or a tap on its label: after the words)");
};

for (const who of ["coach", "client"]) {
  test("v388: a tap on the note sheet's box brings the keys with the sheet standing still (" + (who === "coach" ? "his Note to <client>" : "her Note to your coach") + ")", () => {
    const r = probe(); assert.ok(!r.error, r.error); const n = r["note-" + who];
    still(n.tap, "psText", "the empty box");
    still(n.withWords, "psText", "a box with words in it, tapped at their start", true);
    assert.ok(n.withWords.caret < 6, "the cursor where the finger met the words, as an iPhone's (check round 1: it went to their end; at " + n.withWords.caret + ")");
    assert.strictEqual(n.sheetTop, 0, "the sheet where it opened (right under the status bar on a phone since 28 Dec 2026, as Apple's; 24 below it before)");
  });
}

test("v388: the keys up over a long note: its list gets their room, the line typed stays just above them, the sheet stays, the room goes with them", () => {
  const r = probe(); assert.ok(!r.error, r.error); const l = r.longNote;
  assert.strictEqual(l.room.pad, (l.room.foot - 416 + 16) + "px", "the list's foot: what the keys cover of it and its own 16, as New Client's and the package sheet's (v387: none, nothing to scroll; check round 1: the whole keyboard's height, a short note dragged up into blank room)");
  assert.strictEqual(l.first.moved, 0, "the first letter in the empty box moves nothing (check round 1: the box's empty rows were lifted above the keys)");
  assert.strictEqual(l.typed.lines, 16);
  assert.ok(l.typed.worst <= 416 - 12, "every line typed ended above the keys (bottom " + l.typed.worst + ", the keys at 416; v387: under them)");
  assert.ok(l.typed.bottom >= 416 - 12 - 30, "and just above them, not thrown up the sheet (" + l.typed.bottom + ")");
  assert.ok(l.typed.scrolled > 0, "the list scrolled under the sheet's top");
  assert.strictEqual(l.typed.sheetTop, l.typed.sheetTop0, "the sheet itself never moved");
  assert.strictEqual(l.sheetTop, 0);
  assert.strictEqual(l.typed.focused, true);
  assert.strictEqual(l.midEdit.moved, false, "a word typed inside the note moves nothing (the box measured with its height let go made the list jump back)");
  assert.strictEqual(l.returns.atEnd, false, "Return pressed inside the note, its last lines below");
  for (const y of l.returns.after) assert.ok(y <= 416 - 12 + 1, "the cursor's own line stays above the keys (" + l.returns.after.join(", ") + "; check round 1: only the note's end was followed)");
  assert.ok(l.glide.mid.pad > 16 && l.glide.mid.pad < l.glide.p0 && l.glide.mid.y > 0 && l.glide.mid.y < l.glide.y0, "the keys going: the room and the words glide down with them (" + JSON.stringify(l.glide) + "; check round 1: dropped in one step, the words jumped " + l.glide.y0 + " points)");
  assert.deepStrictEqual(l.glide.end, { pad: "", y: 0 }, "the keys gone: the list as it was");
});

test("v388: the note sheet's chat keeps its own lift (v346): its box takes the tap as before, no room added to the list", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  assert.strictEqual(r.chat.chat, true, "a chat on the exercise");
  still(r.chat.tap, "psChatText", "the chat's box");
  assert.strictEqual(r.chat.room, "", "the list's foot as it was: the chat fits the room above the keys its own way");
});

test("v388: every other sheet's box the same: New folder's name, Add instructions, a package's Name (and its label) and Price, New Client", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  still(r.ask, "askInput", "New Folder's name");
  still(r.instructions, "noteField", "Add Instructions");
  still(r.pkName, "pkName", "a package's Name");
  assert.strictEqual(r.pkOrder.coarse, true, "a touch screen");
  assert.deepStrictEqual(r.pkOrder.typing, ["-1", "-1"], "while Name is typed in, Client sees and Price leave the keyboard's order: iOS's \u02c4 \u02c5 greyed (check round 1, F8: its \u02c5 slid the sheet 25, then 176 points)");
  assert.deepStrictEqual(r.pkOrder.afterTab, [null, null], "a keyboard's Tab puts them back first");
  assert.deepStrictEqual(r.pkOrder.again, ["-1", "-1"]); assert.deepStrictEqual(r.pkOrder.blurred, [null, null], "Name let go: all back in the order");
  still(r.pkNameWord, "pkName", "the word Name beside it (the box's label)");
  still(r.pkPrice, "pkPrice", "a package's Price");
  assert.ok(r.pkPrice.reveal.startedUnder, "Price began under the keys' top less 56");
  assert.ok(r.pkPrice.reveal.scrolled > 0 && r.pkPrice.reveal.bottom <= 416 - 56, "its list scrolled it up into sight, never the page (bottom " + r.pkPrice.reveal.bottom + ", scrolled " + r.pkPrice.reveal.scrolled + ")");
  still(r.newClient, "ncFirst", "New Client's First Name (its own since v372)");
});

test("v388: a box on a page (not over it) is left to the browser, as before: an iPhone scrolls a page's own box into sight", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  assert.strictEqual(r.pageBox.end.prevented, false, "the touch is the browser's");
  assert.strictEqual(r.pageBox.focus, null, "no focus from the app");
  assert.strictEqual(r.pageBox.active, "tTitle", "the workout's title took the tap");
  assert.deepStrictEqual(r.errors, []);
});

test("v388 check round 1: the cursor where the finger meets a long note's words, and that line kept above the keys (even when they come late) and below the sheet's bar", () => {
  const r = probe(); assert.ok(!r.error, r.error); const c = r.caretAt;
  still(c.tap2, "psText", "line 2 of 18", true);
  assert.strictEqual(c.at2.line, 2, "the cursor on line 2 (check round 1: on line 18, the end)"); assert.strictEqual(c.at2.scrolled, 0, "the list never scrolled line 2 away");
  still(c.tap14, "psText", "line 14, low on the screen", true);
  assert.strictEqual(c.at14.line, 14); assert.ok(c.y14 > 416 - 56, "line 14 began where the keys come");
  assert.ok(c.at14.scrolled > 0 && c.at14.lineBottom <= 416 - 56, "once the keys came (after the first look at 380 ms), line 14 scrolled just above them (" + c.at14.lineBottom + ")");
  assert.ok(c.tight.at.lineTop >= c.tight.at.bar && c.tight.at.lineBottom <= c.tight.at.keys, "180 points above the keys (a phone on its side): the line between the bar and the keys (" + JSON.stringify(c.tight.at) + "; check round 1: lifted under the see-through bar)");
});

test("v388 check round 1: a tap that only closes a menu, or a double press's second, puts no keyboard up; a package name already taken is shown", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  assert.strictEqual(r.menuTap.menuUp, true, "Session type's menu up");
  assert.deepStrictEqual(r.menuTap.after, { menuUp: false, active: "pkType" }, "a tap on Price only closes it, as every menu's dismissing tap (check round 1: Price took the focus and the keyboard)");
  assert.strictEqual(r.secondPress.askGone, true); assert.ok(r.secondPress.gap > 0 && r.secondPress.gap < 300, "the second tap " + r.secondPress.gap + " ms after Cancel's click (tries: " + r.secondPress.tries + ")");
  assert.notStrictEqual(r.secondPress.active, "psText", "a tap on the note's box 120 ms after Cancel is a double press's second: eaten, as askEat's (check round 1: the box took the focus)");
  still(r.secondPress.later, "psText", "the next tap, later");
  assert.ok(r.pkTaken.y0 > 0, "the list scrolled down"); assert.strictEqual(r.pkTaken.still, true, "Save refused");
  assert.strictEqual(r.pkTaken.active, "pkName"); assert.deepStrictEqual(r.pkTaken.selected, [0, 8], "its words selected");
  assert.strictEqual(r.pkTaken.inSight, true, "Name in sight under the sheet's head (check round 1: left scrolled out of sight)");
});

test("v388 check round 2: the cursor's line is counted as the box lays its words out (a word wrapped whole, a trailing line, a long address); lines deleted at the end of a long note with little room never take it under the bar", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  for (const c of r.caretLines) { assert.ok(c.checked > 10, "the box's own answers read"); assert.strictEqual(c.bad, 0, "every cursor place on its own line (G1: one short inside a word wrapped whole)"); }
  for (const y of r.deletes.tops) assert.ok(y >= r.deletes.bar - 1, "200 points above the keys: the cursor's line after each line deleted stays under the bar's foot " + r.deletes.bar + " (" + r.deletes.tops.join(", ") + "; G2: it went up under the bar and stayed)");
});

test("v388 check round 2: Add instructions holding a long text, a tap on its line 4 with the keys down: once the keys come and cap the box, the cursor's line shows within it", () => {
  const r = probe(); assert.ok(!r.error, r.error); const c = r.capped;
  still(c.tap, "noteField", "the instructions' line 4", true);
  assert.strictEqual(c.at.line, 4, "the cursor on line 4");
  assert.strictEqual(c.at.capped, true, "the box capped by its sheet's lift, scrolling in itself");
  assert.ok(c.at.top >= c.at.pt - 1 && c.at.cb <= c.at.h - c.at.pb + 1, "line 4 inside the box's sight (" + JSON.stringify(c.at) + "; G3: hidden under its foot)");
});

test("v388 check round 2: New Client's boxes go by the same rule (the cursor where the finger meets the words); a menu's dismissing tap on Search opens nothing; a tap that only stops a coasting list puts no keyboard up", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  still(r.ncCaret, "ncFirst", "New Client's First Name holding Johnathan, tapped after its third letter", true);
  assert.ok(r.ncCaret.caret >= 2 && r.ncCaret.caret <= 4, "the cursor where the finger met the words (" + r.ncCaret.caret + "; L1: its own touchend put it after them)");
  assert.strictEqual(r.searchUnderMenu.menuUp, true, "the Clients page's menu up");
  assert.strictEqual(r.searchUnderMenu.after.menuUp, false, "the tap closes the menu");
  assert.notStrictEqual(r.searchUnderMenu.after.active, "cSearchIn", "and goes no further: Search not opened, no keyboard (L2: Search opened; older, v387 the same)");
  assert.strictEqual(r.coast.coasting.end.prevented, false, "a tap on a note still coasting from a flick is left to iOS, which only stops the list: WebKit begins no tap then (L3; Chrome, which has no such rule, focuses it itself)");
  assert.strictEqual(r.coast.coasting.focus, null, "the app focuses nothing");
  still(r.coast.still, "psText", "a tap once the list is still", true);
});

test("v388 check round 2: the instructions' line 5 stays in the box's sight when its sheet measures again; letters typed in the note never re-read the top strip; Only you to With while typing pins the chat where it rests", () => {
  const r = probe(); assert.ok(!r.error, r.error); const c = r.relift;
  still(c.tap, "noteField", "the instructions' line 5 of 5", true);
  for (const k of ["first", "again"]) { const a = c[k]; assert.strictEqual(a.line, 5); assert.strictEqual(a.capped, true); assert.ok(a.top >= a.pt - 1 && a.cb <= a.h - a.pb + 1, k + ": line 5 in the box's sight (" + JSON.stringify(a) + "; G4: a second measure took it back out of sight)"); }
  assert.strictEqual(r.strip.toggles, 0, "ten letters typed with the keys up: the top strip's mark never toggled (G5: 22 times, the hidden copy added to the page's body at each letter)");
  const w = r.switchWith; assert.ok(/^\d+px$/.test(w.room), "the note's room while typing Only you"); assert.strictEqual(w.at0, "", "With tapped: the room gone at once, before the chat is pinned (G6: the chat drawn in the note's room, then dropped)");
  assert.deepStrictEqual([w.up.chat, w.up.pinned, w.down.pinned], [true, true, true], "the chat at its newest");
  assert.strictEqual(w.down.newest, w.up.newest, "the keys going move the newest message nowhere (" + w.up.newest + " then " + w.down.newest + ")");
});

test("v388 check round 3: the chat coasting from a flick, a tap on the chat's own box under it is still the app's: focused with the sheet still", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  assert.strictEqual(r.chatCoast.chat, true, "a chat");
  still(r.chatCoast.tap, "psChatText", "the chat's box, outside the coasting list (M1: stood aside for any list's coasting, and iOS's own focus slid the sheet)");
});

test("v388 check round 3: the page coasting from a flick, a tap on Search (a bar's box over it) opens it at once, as since v372", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  still(r.pageCoast, "cSearchIn", "Search over the coasting page (M2: left to iOS, which would only stop the page; Messages' box over its moving conversation takes the first tap)");
});

test("v388 check round 4: the keys gone a moment ago (the room still gliding away, the list moving), a tap on the note is the app's: the sheet still", () => {
  const r = probe(); assert.ok(!r.error, r.error);
  assert.strictEqual(r.afterGlide.gliding, true, "the room still gliding away");
  still(r.afterGlide.tap, "psText", "the note, 170 ms after the keys went, 0.6 s after a drag of the list (R4-2: the glide counted as a flick's coasting, and iOS's own focus slid the sheet)", true);
});
