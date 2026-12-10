// v363, the owner's asks of 7 Dec 2026 in the chats: "long press on a note gives option to delete but also copy and if it is a link I want you to recognize"
// and "Clicking on the link gives me option to open link and long press delete or copy link and open link as well"; "Build" after the pictures
// (.claude/mockups/note-menus/Note-menus-mockup.jpg). The links a note's words hold (findLinks, util.js), and in headless Chrome (menus-v363-probe.mjs)
// the menus: a message held lifts in the app's own touch and hold, Copy and Delete (one's own; his side hers too), Open Link and Copy Link first when its
// words hold a link; a tap on a link: its address, Open Link, Copy Link; her app: his message to copy only; over the note sheet; with the keyboard up;
// a Mac's right-click. Every check of the menus fails on v362 (a hold there asked to delete at once, and only one's own; no link was a link).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { findLinks } from "../app/util.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "menus-v363-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));
const links = (s) => findLinks(s).map((l) => [s.slice(l.start, l.end), l.url]);

test("findLinks: an address with http(s)://, one starting www., a bare name with a known ending; https:// put before a bare one", () => {
  assert.deepStrictEqual(links("Is my form close to this one? https://youtu.be/Fr2pTqYk3cM"), [["https://youtu.be/Fr2pTqYk3cM", "https://youtu.be/Fr2pTqYk3cM"]]);
  assert.deepStrictEqual(links("see www.example.com."), [["www.example.com", "https://www.example.com"]], "the full stop is the sentence's");
  assert.deepStrictEqual(links("watch youtube.com/watch?v=abc123, then rest"), [["youtube.com/watch?v=abc123", "https://youtube.com/watch?v=abc123"]], "the comma is the sentence's");
  assert.deepStrictEqual(links("go to example.com"), [["example.com", "https://example.com"]]);
  assert.deepStrictEqual(links("bit.ly/3xYz! and t.co/abc"), [["bit.ly/3xYz", "https://bit.ly/3xYz"], ["t.co/abc", "https://t.co/abc"]], "a short ending with a path");
  assert.deepStrictEqual(links("(see https://en.wikipedia.org/wiki/Squat_(exercise))"), [["https://en.wikipedia.org/wiki/Squat_(exercise)", "https://en.wikipedia.org/wiki/Squat_(exercise)"]], "its own brackets kept, the sentence's left out");
  assert.deepStrictEqual(links("HTTP://Example.COM/x"), [["HTTP://Example.COM/x", "HTTP://Example.COM/x"]]);
});

test("findLinks: never half an email, a short word-like ending with no path, a decimal, or an address with no name", () => {
  for (const s of ["mail me at jane@example.com", "Should.be fine", "Do.it now", "Thats.it", "e.g. 1.5x bodyweight", "https:// alone", "www. alone", "a.b.c", "3.5 kg", ""]) assert.deepStrictEqual(links(s), [], s);
  for (const s of ["Knee felt ok.No pain today", "great.At the gym", "Done.In 5", "Mr.Fit", "Health.app", "tomorrow.News", "Example.COM.", "spiegel.de"]) assert.deepStrictEqual(links(s), [], "round 1, R1-5: " + s + " (a sentence's next word typed with no space; a word-like ending needs a path)");
  for (const [t, url] of [["Is my depth ok? youtu.be/Fr2pTqYk3cM\u2026", "https://youtu.be/Fr2pTqYk3cM"], ["bit.ly/3xYzAbc\u2026", "https://bit.ly/3xYzAbc"], ["youtu.be/Fr2pTqYk3cM\u2014watch the knees", "https://youtu.be/Fr2pTqYk3cM"], ["Watch this youtu.be/Fr2pTqYk3cM\u{1F4AA}", "https://youtu.be/Fr2pTqYk3cM"], ["instagram.com/p/C1a2B3c4D5e\u{1F60A}", "https://instagram.com/p/C1a2B3c4D5e"], ["https://www.google.com/maps/place/Gym/@34.05,-118.24,15z", "https://www.google.com/maps/place/Gym/@34.05,-118.24,15z"]]) assert.deepStrictEqual(findLinks(t).map((l) => l.url), [url], "round 2, R2-1: " + t + " (the \u2026, a dash or an emoji typed straight after a link is not its address)");
  assert.deepStrictEqual(findLinks("Gym in Prague equinox.com/clubs\u{1F1E8}\u{1F1FF} and equinox.com/clubs\u{1F1FA}\u{1F1F8}").map((l) => l.url), ["https://equinox.com/clubs", "https://equinox.com/clubs"], "round 3, R3-3: a flag typed straight after a link is not its address");
  assert.deepStrictEqual(links("spiegel.de/x and Youtube.com/watch?v=1"), [["spiegel.de/x", "https://spiegel.de/x"], ["Youtube.com/watch?v=1", "https://Youtube.com/watch?v=1"]], "with a path they are links; a name typed with a capital at a sentence's start still is");
});

test("findLinks: a 500-character note of the worst kinds reads in well under 50 ms", () => {
  for (const s of ["a".repeat(500), "a-".repeat(250), "a.".repeat(250), "ab.".repeat(160) + "!", "x".repeat(499) + "."]) { const t0 = performance.now(); findLinks(s); assert.ok(performance.now() - t0 < 50, s.slice(0, 10)); }
});

test("his chat page: every message held for its menu, a link is a link; Copy, Delete; with a link Open Link and Copy Link first, each doing its job", () => {
  const r = probe(); assert.strictEqual(r.error, undefined, r.error); const g = r.page; assert.strictEqual(g.error, undefined, g.error);
  assert.deepStrictEqual(g.bubbles, [
    ["Jane: Felt my lower ba", true, [], "Touch and hold for Copy, Delete"],
    ["You: Brace first.", true, [], "Touch and hold for Copy, Delete"],
    ["Jane: Is my form close", true, [["https://youtu.be/Fr2pTqYk3cM", "https://youtu.be/Fr2pTqYk3cM"]], "Touch and hold for Open Link, Copy Link, Copy, Delete"],
  ]);
  assert.deepStrictEqual([g.plain.up, g.plain.rows], [true, ["Copy", "Delete"]], "a note held: Copy, Delete (on his side hers too)");
  assert.deepStrictEqual(g.copied, ["Felt my lower back round. Can you check?"], "Copy: the note's words");
  assert.deepStrictEqual(g.link.rows, ["Open Link", "Copy Link", "Copy", "Delete"], "a note with a link held: the link's two first");
  assert.deepStrictEqual(g.copiedLink, ["https://youtu.be/Fr2pTqYk3cM"], "Copy Link: the address");
  assert.deepStrictEqual(g.opened, [["https://youtu.be/Fr2pTqYk3cM", "_blank", "noopener,noreferrer"]], "Open Link: in Safari, over the app");
  assert.deepStrictEqual(g.mine.rows, ["Copy", "Delete"], "his own answer: the same");
  assert.deepStrictEqual([g.tap.up, g.tap.title, g.tap.rows, g.tapLink], [true, "youtu.be/Fr2pTqYk3cM", ["Open Link", "Copy Link"], true], "a tap on the link: its address over Open Link and Copy Link, under the link");
  assert.deepStrictEqual(g.tapCopied, ["https://youtu.be/Fr2pTqYk3cM"]);
});

test("her app: his message to copy only (she can't delete his), hers to copy and delete", () => {
  const r = probe(); assert.strictEqual(r.her.error, undefined, r.her.error);
  assert.deepStrictEqual([r.her.his.rows, r.her.hers.rows], [["Copy"], ["Copy", "Delete"]]);
});

test("the note sheet from his workout: a message held there lifts over the sheet, its menu on top; the tap that closes it reaches nothing under the dim", () => {
  const r = probe(); const s = r.sheet; assert.strictEqual(s.error, undefined, s.error);
  assert.deepStrictEqual([s.menu.up, s.menu.rows, s.rowOnTop, s.dimOver], [true, ["Copy", "Delete"], true, true], "the menu over the sheet, the dim over its top");
  assert.deepStrictEqual(s.after, { menu: false, own: false }, "the tap on the dim over his With | Only you switch closed the menu and left the switch (it flipped to Only you while the dim was inert)");
});

test("with the keyboard up in his chat, a message held still opens its menu, above the keys; a Mac's right-click opens it too, and Delete on a focused message asks", () => {
  const r = probe(); assert.strictEqual(r.keys.error, undefined, r.keys.error); assert.strictEqual(r.mac.error, undefined, r.mac.error);
  assert.deepStrictEqual([r.keys.up, r.keys.rows], [true, ["Copy", "Delete"]], "held while typing: its menu (as Messages)");
  assert.ok(r.keys.menuFoot <= r.keys.keysTop - 8, "the menu ends above the keys (" + r.keys.menuFoot + " vs " + r.keys.keysTop + ")");
  assert.deepStrictEqual(r.mac.right, { up: true, rows: ["Copy", "Delete"] }, "a right-click: the same menu at the pointer");
  assert.deepStrictEqual(r.mac.asked, { up: true, title: "Delete this note?" }, "Delete on the keyboard: asks, as before");
});

test("check round 1 (R1-1 to R1-4, R1-6 to R1-8): the words of a video post name the video; his Only you note lifts on its ground; printed, the bar once; Escape over the note sheet closes the menu alone; a hold's slide never pulls the sheet; a Mac's click-and-hold; a link tapped with the keys up", () => {
  const P = probe(), r = P.r1; for (const k of ["r1a", "r1b", "r1c", "r1d", "r1e"]) assert.strictEqual(P[k] && P[k].error, undefined, k + ": " + (P[k] && P[k].error));
  assert.deepStrictEqual(r.vidAsk, { up: true, title: "Delete this video?" }, "R1-1: the words held, Delete asks about the video (the post goes whole), as v362");
  assert.strictEqual(r.ownInChat, false, "v367: his note only he sees is never in the conversation");
  assert.ok(/^rgb\(/.test(r.ownGround || ""), "R1-2 (v367: his row, held on the sheet's Only you side): its lifted copy on an opaque ground, never see-through (" + JSON.stringify(r.ownGround) + ")");
  assert.strictEqual(r.print, "absolute", "R1-3: printed, the bar is the first page's alone");
  assert.deepStrictEqual(r.escape, { menu: false, sheet: true }, "R1-4: Escape closes the menu and leaves the note sheet");
  assert.deepStrictEqual(r.slideMid, { menu: true, moved: "" }, "R1-6: held, then slid down 360 points: the menu stays, the sheet does not move");
  assert.deepStrictEqual(r.slideEnd, { sheet: true, menu: true, moved: "" }, "R1-6: let go: the sheet still up, the menu still there to pick from");
  assert.deepStrictEqual(r.macHold, { during: { up: true, rows: ["Open Link", "Copy Link", "Copy", "Delete"] }, after: ["Open Link", "Copy Link", "Copy", "Delete"] }, "R1-7: the Mac's click-and-hold on the link: the message's menu, kept at the release (its click is not the link's tap)");
  const k = r.keysTap; assert.deepStrictEqual([k.up, k.rows, k.focus], [true, ["Open Link", "Copy Link"], "pcText"], "R1-8: a link tapped while answering: its menu, the answer box keeps the keys");
  assert.ok(k.foot <= k.keysTop - 8, "R1-8: the menu above the keys (" + k.foot + " vs " + k.keysTop + ")");
});

test("check round 2: a Mac's press-slide-let-go onto Copy copies, and the next click on that message's link opens its menu (R2-2); a link's menu goes as the note sheet is pulled away (R2-3); a tap on a message while answering keeps the keys (round 2's note, measured on the simulator)", () => {
  const P = probe(); for (const k of ["r2a", "r2b", "r2c"]) assert.strictEqual(P[k] && P[k].error, undefined, k + ": " + (P[k] && P[k].error)); const r = P.r2;
  assert.deepStrictEqual(r.slidePick, { copied: ["Is my form close to this one? https://youtu.be/Fr2pTqYk3cM"], menu: false }, "R2-2: let go on Copy: copied, the menu gone");
  assert.deepStrictEqual(r.nextLinkClick, { up: true, title: "youtu.be/Fr2pTqYk3cM" }, "R2-2: the next click on the link opens its menu (the hold left nothing armed)");
  assert.deepStrictEqual([r.pull.before, r.pull.during, r.pull.after], [true, false, { menu: false, sheet: false }], "R2-3: the link's menu goes as the sheet starts to move, nothing left over the workout");
  assert.deepStrictEqual(r.tapKeys, { his: "pcText", hers: "pcText", menu: false }, "a tap on his message, and on her own, leaves her answer box the focus (and a phone its keyboard)");
});

test("check round 3: a hold's menu closed by a tap outside it while answering keeps the answer box (R3-1); a link's menu in the note sheet goes when a sync draws the chat anew (R3-2)", () => {
  const P = probe(); for (const k of ["r3a", "r3b"]) assert.strictEqual(P[k] && P[k].error, undefined, k + ": " + (P[k] && P[k].error)); const r = P.r3;
  assert.deepStrictEqual(r.dimTap, { opened: true, menu: false, focus: "pcText" }, "R3-1: the menu closed, the focus (a phone's keys) still in the answer box");
  assert.deepStrictEqual(r.sync, { before: true, shown: true, menu: false }, "R3-2: her new note drawn, the link's menu gone with the old chat");
});

test("check round 4: an email's first half is no link, whatever its ending (R4-1); a message held lifts in round corners (R4-2; its Only you half went with v367)", () => {
  for (const s of ["kate.fitness@example.com", "alex.dev@example.com", "sam.health@example.org", "jane.info@example.net", "mike.ca@example.com", "jane.fitness+coach@example.com", "j.fitness.co@example.com", "My new email is kate.fitness@example.com, send the plan there"]) assert.deepStrictEqual(links(s), [], "R4-1: " + s);
  assert.deepStrictEqual(links("write to kate.fitness@example.com or see kate.fitness"), [["kate.fitness", "https://kate.fitness"]], "R4-1: the same name alone, after the email, is still a link");
  assert.deepStrictEqual(links("equinox.com @ 6pm"), [["equinox.com", "https://equinox.com"]], "R4-1: an @ after a space is no email");
  const P = probe(); assert.strictEqual(P.r4a && P.r4a.error, undefined, "r4a: " + (P.r4a && P.r4a.error)); const r = P.r4, o = r.own || {};
  assert.ok(r.opened && o.up, "R4-2: a message held, its menu up (" + JSON.stringify(r) + ")");
  assert.strictEqual(r.mineInChat, false, "v367: his note only he sees is never in the conversation (its dashed outline, R4-2's first half, went with it)");
  assert.ok(["", "round", "superellipse(1)"].includes(o.corner), "R4-2: the lift's corners round, as the message's (" + o.corner + ": Chrome writes round as superellipse(1), the cards' squircle as superellipse(2); empty where the browser has no corner-shape)");
});

test("check round 5: while answering, the newest message held and the finger slid onto its menu's last row over the answer bar: the keys and the menu stay, and the row is picked (R5-1), on his page and in the note sheet", () => {
  const P = probe(); assert.strictEqual(P.r5a && P.r5a.error, undefined, "r5a: " + (P.r5a && P.r5a.error));
  for (const k of ["page", "sheet"]) { const s = P.r5[k] || {};
    assert.ok(s.up && /See you then\.$/.test(s.newest) && s.crossed, k + ": the newest message's menu up, the slide ending on Delete below the answer bar's top (" + JSON.stringify(s) + ")");
    assert.deepStrictEqual([s.mid.menu, s.mid.blurs, s.end.asked], [true, 0, "Delete this note?"], k + ": R5-1: the keys kept through the slide, the menu with them, and the lift on Delete asks (" + JSON.stringify(s) + ")"); }
});

test("found on the iOS simulator after round 5: a held finger's lift that comes late, with a new finger already down (iOS keeps it back while the keyboard is up), takes nothing from the new tap; the hold's own lift still goes nowhere", () => {
  const P = probe(); assert.strictEqual(P.s6a && P.s6a.error, undefined, "s6a: " + (P.s6a && P.s6a.error)); const s = P.s6;
  assert.ok(s.late.up && s.late.ends.length >= 1, "the menu up, the lifts heard (" + JSON.stringify(s.late) + ")");
  assert.deepStrictEqual(s.late.ends[0], { n: 1, prevented: false }, "the held finger's late lift, the new finger down: not prevented, so the new tap's click (Copy) comes (" + JSON.stringify(s.late) + ")");
  assert.deepStrictEqual([s.own.up, s.own.ends[0]], [true, { n: 0, prevented: true }], "a hold let go alone: the menu stays, its lift prevented (no click on the message), as before");
  assert.ok(s.gone.closed && s.gone.ends.length >= 1, "the menu closed by Escape under the finger (" + JSON.stringify(s.gone) + ")");
  assert.deepStrictEqual(s.gone.ends[0], { n: 1, prevented: false }, "after the menu went, the held finger's late lift with a new finger down: not prevented either");
});

test("check round 6: a phone turned sideways with the keys up: a held message's 4-row menu stays in what shows above the keys and scrolls there, Open Link in reach (R6-1)", () => {
  const P = probe(); assert.strictEqual(P.r6a && P.r6a.error, undefined, "r6a: " + (P.r6a && P.r6a.error)); const s = P.r6.side || {};
  assert.ok(P.r6.opened && s.up && s.focus === "pcText", "the menu up, the answer box still the focus (" + JSON.stringify(s) + ")");
  assert.deepStrictEqual((s.rows || []).map((r) => r[0]), ["Open Link", "Copy Link", "Copy", "Delete"], "her note with a link: four rows");
  assert.ok(s.pop[0] >= 0 && s.pop[1] <= s.keysTop, "R6-1: the menu inside what shows, above the keys (" + JSON.stringify(s) + ")");
  assert.ok(s.rows[0][1] >= 0 && s.rows[0][3] && s.rows[1][3], "R6-1: Open Link and Copy Link on screen and in reach of a tap (" + JSON.stringify(s.rows) + ")");
  assert.ok(s.long, "R6-1: the menu scrolls there, as a long list does");
});

test("check round 7: with the keys up, a hold's late lift after its menu went is no tap, on the words or the link (R7-2); sideways, the capped menu scrolls under a finger to Delete and opens at its top again (R7-1)", () => {
  const P = probe(); for (const k of ["r7a", "r7b"]) assert.strictEqual(P[k] && P[k].error, undefined, k + ": " + (P[k] && P[k].error)); const r = P.r7;
  for (const k of ["words", "link"]) { const w = r[k] || {};
    assert.ok(w.up && w.gone, k + ": the hold's menu up, then gone with the finger still down (" + JSON.stringify(w) + ")");
    assert.deepStrictEqual([w.first, w.menu], [{ n: 1, prevented: false }, false], k + ": R7-2: the late lift (a new finger down) not prevented, and no link menu opened by it (" + JSON.stringify(w) + ")"); }
  const s = r.side || {};
  assert.ok(s.first && s.first.up && s.first.long && s.first.scroll === 0 && s.first.all > s.first.room, "sideways: the capped menu, at its top, with more rows than room (" + JSON.stringify(s.first) + ")");
  assert.ok(s.first.pan === "pan-y" && s.scrolled.up && s.scrolled.scroll > 0 && s.scrolled.del, "R7-1: a finger's drag scrolls it, Delete then in reach (" + JSON.stringify(s) + ")");
  assert.ok(s.again && s.again.up && s.again.scroll === 0, "R7-1: the next capped menu opens at its top, Open Link first (" + JSON.stringify(s.again) + ")");
});
